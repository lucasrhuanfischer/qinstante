import { Inject, Injectable } from '@nestjs/common';

import ConvertToPaidErrors from './convertToPaid.error';
import { ConvertToPaidDTO } from './dto/convertToPaid.dto';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import EventStatus from '@/module/event/domain/event/eventStatus';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { PlanTypeEnum } from '@/shared/types/billing/plan';
import { EventStatusEnum } from '@/shared/types/event/event';

@Injectable()
export class ConvertToPaidService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository,
    private readonly createPaymentService: CreatePaymentService,
  ) {}

  async execute(dto: ConvertToPaidDTO) {
    const event = await this.eventRepo.findCompleteById(dto.eventId);

    if (!event) {
      throw new ConvertToPaidErrors.EventNotFound();
    }

    if (!dto.isAdmin && event.userId.toValue() !== dto.userId) {
      throw new ConvertToPaidErrors.NotEventOwner();
    }

    // Idempotência: já existe um pagamento pendente válido → retorna o mesmo paymentUrl.
    if (event.status.value === EventStatusEnum.PENDING_PAYMENT && event.payment?.paymentUrl) {
      return event;
    }

    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (!plan) {
      throw new ConvertToPaidErrors.PlanNotFound();
    }

    const payment = await this.createPaymentService.execute({ event, plan });

    if (!payment) {
      // Sem cobrança (ex.: plano gratuito): apenas publica.
      event.status = EventStatus.create(EventStatusEnum.PUBLISHED);
    } else {
      event.payment = payment;
      event.paymentId = payment.id;
      event.status = EventStatus.create(EventStatusEnum.PENDING_PAYMENT);
    }

    await this.eventRepo.update(event);

    return event;
  }
}
