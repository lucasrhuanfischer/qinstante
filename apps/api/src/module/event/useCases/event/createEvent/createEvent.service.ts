import { Inject, Injectable } from '@nestjs/common';
import { addDays, differenceInDays, endOfDay, startOfDay, subDays } from 'date-fns';

import CreateEventErrors from './createEvent.error';
import { CreateEventDTO } from './dto/createEvent.dto';

import Plan from '@/module/billing/domain/plan/plan';
import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import Event from '@/module/event/domain/event/event';
import EventSlug, { EVENT_SLUG_MAX_LENGTH } from '@/module/event/domain/event/eventSlug';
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
import {
  MAX_EVENT_DAYS_RANGE,
  MAX_TRIALS_PER_WINDOW,
  TRIAL_ACCESS_DAYS,
  TRIAL_CREATION_WINDOW_DAYS,
} from '@/shared/utils';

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

    if (event.isTrial) {
      event.availableUntil = endOfDay(addDays(event.endAt, this.resolveTrialAccessDays(plan)));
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

    if (dto.isTrial && !isAdmin) {
      const since = subDays(new Date(), TRIAL_CREATION_WINDOW_DAYS);
      const recentTrials = await this.eventRepo.countTrialsByUserIdSince(userId, since);

      if (recentTrials >= MAX_TRIALS_PER_WINDOW) {
        throw new CreateEventErrors.TrialWeeklyLimitReached(TRIAL_CREATION_WINDOW_DAYS);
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
      const candidate = EventSlug.create(this.withSuffix(base.value, String(suffix)));

      if (!(await this.eventRepo.findBySlug(candidate))) {
        return candidate;
      }
    }

    return EventSlug.create(this.withSuffix(base.value, Math.random().toString(36).slice(2, 6)));
  }

  private withSuffix(base: string, suffix: string): string {
    const maxBaseLength = EVENT_SLUG_MAX_LENGTH - suffix.length - 1;

    return `${base.slice(0, maxBaseLength).replace(/[-_]+$/, '')}-${suffix}`;
  }

  // O trial nunca dá mais tempo de galeria que o plano pago; sem plano válido vale a janela padrão do trial.
  private resolveTrialAccessDays(plan?: Plan | null): number {
    if (!plan?.accessDays || plan.accessDays < 1) {
      return TRIAL_ACCESS_DAYS;
    }

    return Math.min(TRIAL_ACCESS_DAYS, plan.accessDays);
  }
}
