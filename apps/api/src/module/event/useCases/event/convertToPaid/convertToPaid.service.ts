import { Inject, Injectable } from '@nestjs/common';

import ConvertToPaidErrors from './convertToPaid.error';
import { ConvertToPaidDTO } from './dto/convertToPaid.dto';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import Event from '@/module/event/domain/event/event';
import EventStatus from '@/module/event/domain/event/eventStatus';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { PaymentStatusEnum } from '@/shared/types/billing/payment';
import { PlanTypeEnum } from '@/shared/types/billing/plan';
import { EventStatusEnum } from '@/shared/types/event/event';

const CONVERTIBLE_STATUSES = [EventStatusEnum.DRAFT, EventStatusEnum.PENDING_PAYMENT];

@Injectable()
export class ConvertToPaidService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository,
    private readonly createPaymentService: CreatePaymentService,
  ) {}

  async execute(dto: ConvertToPaidDTO) {
    const event = await this.eventRepo.findCompleteById(dto.eventId);

    if (!event || (!dto.isAdmin && event.userId.toValue() !== dto.userId)) {
      throw new ConvertToPaidErrors.EventNotFound();
    }

    if (!event.isTrial || !CONVERTIBLE_STATUSES.includes(event.status.value)) {
      throw new ConvertToPaidErrors.EventNotConvertible();
    }

    if (this.hasOpenCheckout(event)) {
      return event;
    }

    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (!plan) {
      throw new ConvertToPaidErrors.PlanNotFound();
    }

    const payment = await this.createPaymentService.execute({ event, plan });

    if (!payment) {
      event.status = EventStatus.create(EventStatusEnum.PUBLISHED);
      event.endTrial(plan.accessDays);
    } else {
      event.payment = payment;
      event.paymentId = payment.id;
      event.status = EventStatus.create(EventStatusEnum.PENDING_PAYMENT);
    }

    await this.eventRepo.update(event);

    return event;
  }

  private hasOpenCheckout(event: Event): boolean {
    return (
      event.status.value === EventStatusEnum.PENDING_PAYMENT &&
      event.payment?.status.value === PaymentStatusEnum.PENDING &&
      !!event.payment?.paymentUrl
    );
  }
}
