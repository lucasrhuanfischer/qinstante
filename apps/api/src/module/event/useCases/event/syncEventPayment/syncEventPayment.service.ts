import { Inject, Injectable, Logger } from '@nestjs/common';

import SyncEventPaymentErrors from './syncEventPayment.error';

import PaymentStatus from '@/module/billing/domain/payment/paymentStatus';
import EventStatus from '@/module/event/domain/event/eventStatus';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { makePaymentGatewayByType } from '@/shared/infra/paymentGateway/factories/paymentGateway';
import { EventStatusEnum, PaymentIntegratorEnum, PaymentStatusEnum } from '@/shared/types';

interface SyncEventPaymentRequest {
  id: string;
  userId: string;
  isAdmin: boolean;
}

@Injectable()
export class SyncEventPaymentService {
  private readonly logger = new Logger(SyncEventPaymentService.name);

  constructor(@Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository) {}

  async execute({ id, userId, isAdmin }: SyncEventPaymentRequest) {
    const event = await this.eventRepo.findCompleteById(id);

    if (!event || (!isAdmin && event.userId.toValue() !== userId)) {
      throw new SyncEventPaymentErrors.NotFound();
    }

    if (event.status.value !== EventStatusEnum.PENDING_PAYMENT || !event.payment) {
      return event;
    }

    let linkStatus: string;

    try {
      const gateway = makePaymentGatewayByType(PaymentIntegratorEnum.STRIPE);
      linkStatus = await gateway.getPaymentLinkStatus(event.payment.integratorId);
    } catch (error) {
      this.logger.error(`Failed to fetch payment status for event ${id}`, error);
      throw new SyncEventPaymentErrors.GatewayUnavailable();
    }

    if (linkStatus !== 'paid') {
      return event;
    }

    event.status = EventStatus.create(EventStatusEnum.PUBLISHED);
    event.payment.status = PaymentStatus.create(PaymentStatusEnum.APPROVED);
    event.payment.paidAt = new Date();

    await this.eventRepo.update(event);

    return event;
  }
}
