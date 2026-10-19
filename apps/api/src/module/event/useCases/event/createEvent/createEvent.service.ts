import { Inject, Injectable } from '@nestjs/common';
import { addDays, differenceInDays, endOfDay, startOfDay } from 'date-fns';

import CreateEventErrors from './createEvent.error';
import { CreateEventDTO } from './dto/createEvent.dto';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import Event from '@/module/event/domain/event/event';
import EventSlug from '@/module/event/domain/event/eventSlug';
import EventStatus from '@/module/event/domain/event/eventStatus';
import { AddAccessToEvent } from '@/module/event/domain/eventAccess/services/addAccessToEvent/addAccessToEvent.service';
import EventConfig from '@/module/event/domain/eventConfig';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';
import { PlanTypeEnum } from '@/shared/types/billing/plan';
import { EventStatusEnum } from '@/shared/types/event/event';
import { MAX_EVENT_DAYS_RANGE, TRIAL_ACCESS_DAYS } from '@/shared/utils';

@Injectable()
export class CreateEventService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository,
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    private readonly addAccessToEvent: AddAccessToEvent,
    private readonly addFileService: AddFileService,
    private readonly createPaymentService: CreatePaymentService,
  ) {}

  async execute(dto: CreateEventDTO) {
    const { slug, userId } = await this.validatePayload(dto);

    const status = EventStatus.create(this.resolveInitialStatus(dto));

    const event = Event.create({
      ...dto,
      startAt: startOfDay(dto.startAt),
      endAt: endOfDay(dto.endAt),
      userId: UniqueEntityID.create(userId),
      slug,
      status,
    });

    event.config = EventConfig.create({ eventId: event.id });

    this.addAccessToEvent.execute({ event });

    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (plan) {
      if (plan.accessDays > 0) {
        event.availableUntil = endOfDay(addDays(event.endAt, plan.accessDays));
      }

      if (event.status.value === EventStatusEnum.PENDING_PAYMENT) {
        const payment = await this.createPaymentService.execute({ event, plan });

        if (!payment) {
          event.status = EventStatus.create(EventStatusEnum.PUBLISHED);
        }
        event.paymentId = payment?.id;
      }
    }

    // Evento trial: usável de imediato (sem pagamento), com janela de acesso estendida.
    if (event.isTrial) {
      event.availableUntil = endOfDay(addDays(event.endAt, TRIAL_ACCESS_DAYS));
    }

    if (!isEmpty(dto.image)) {
      const file = await this.addFileService.execute({ file: dto.image });

      event.fileId = file.id;
    }

    return this.eventRepo.save(event);
  }

  /**
   * Trial nasce em DRAFT (usável dentro dos limites, sem cobrança; publica via convert-to-paid).
   * isForTesting (admin) publica direto; os demais vão para pagamento.
   */
  private resolveInitialStatus(dto: CreateEventDTO): EventStatusEnum {
    if (dto?.isForTesting) {
      return EventStatusEnum.PUBLISHED;
    }

    if (dto?.isTrial) {
      return EventStatusEnum.DRAFT;
    }

    return EventStatusEnum.PENDING_PAYMENT;
  }

  private async validatePayload(dto: CreateEventDTO) {
    const { slug, endAt, startAt, isAdmin, userId } = dto;

    if (userId) {
      const user = await this.userRepo.findById(userId);

      if (!user) {
        throw new CreateEventErrors.UserNotFound();
      }
    }

    const daysRange = differenceInDays(new Date(endAt), new Date(startAt));

    // Trial tem duração máxima de 7 dias (vale inclusive para admin).
    if (dto.isTrial && daysRange > MAX_EVENT_DAYS_RANGE) {
      throw new CreateEventErrors.TrialMaxDurationExceeded(MAX_EVENT_DAYS_RANGE);
    }

    if (!isAdmin) {
      dto.isForTesting = false;

      if (daysRange > MAX_EVENT_DAYS_RANGE) {
        throw new CreateEventErrors.InvalidEventDaysRange(MAX_EVENT_DAYS_RANGE);
      }
    }

    const eventSlug = EventSlug.create(slug);

    const existingEvent = await this.eventRepo.findBySlug(eventSlug);

    if (existingEvent) {
      // No trial, em vez de erro, deduplica o slug anexando um sufixo e retorna o final.
      if (dto.isTrial) {
        return { userId, slug: await this.resolveUniqueSlug(eventSlug) };
      }

      throw new CreateEventErrors.SlugAlreadyInUse(eventSlug);
    }

    return { userId, slug: eventSlug };
  }

  private async resolveUniqueSlug(base: EventSlug): Promise<EventSlug> {
    for (let suffix = 2; suffix <= 20; suffix++) {
      const candidate = EventSlug.create(`${base.value}-${suffix}`);

      if (!(await this.eventRepo.findBySlug(candidate))) {
        return candidate;
      }
    }

    // Fallback improvável: sufixo aleatório curto.
    return EventSlug.create(`${base.value}-${Math.random().toString(36).slice(2, 6)}`);
  }
}
