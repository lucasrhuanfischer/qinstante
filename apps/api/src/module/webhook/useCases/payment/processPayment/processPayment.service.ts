import { Inject, Injectable } from '@nestjs/common';
import { addDays, endOfDay } from 'date-fns';

import { ProcessPaymentDTO } from './dto/processPayment.dto';

import PaymentStatus from '@/module/billing/domain/payment/paymentStatus';
import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import EventStatus from '@/module/event/domain/event/eventStatus';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { EventStatusEnum, PaymentStatusEnum } from '@/shared/types';

@Injectable()
export class ProcessPaymentService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository,
  ) {}

  async execute(dto: ProcessPaymentDTO) {
    const event = await this.eventRepo.findByPaymentIntegratorId(dto.data.object.id);

    if (!event) {
      throw new GenericErrors.NotFound('Evento não encontrado');
    }

    let newEventStatus: EventStatusEnum | undefined;
    let newPaymentStatus: PaymentStatusEnum | undefined;

    switch (dto.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        newEventStatus = EventStatusEnum.PUBLISHED;
        newPaymentStatus = PaymentStatusEnum.APPROVED;
        break;
      case 'checkout.session.expired':
        newEventStatus = EventStatusEnum.CANCELLED;
        newPaymentStatus = PaymentStatusEnum.EXPIRED;
        break;
      case 'checkout.session.async_payment_failed':
        newEventStatus = EventStatusEnum.PENDING_PAYMENT;
        newPaymentStatus = PaymentStatusEnum.REJECTED;
        break;
    }

    // Tipo de webhook não tratado ou pagamento ausente: nada a fazer.
    if (!newEventStatus || !newPaymentStatus || !event.payment) {
      return;
    }

    const currentPaymentStatus = event.payment.status.value;

    // Idempotência: webhooks podem ser reentregues; não reprocessa o mesmo status.
    if (currentPaymentStatus === newPaymentStatus) {
      return;
    }

    // Não rebaixa um pagamento já aprovado (webhooks podem chegar fora de ordem,
    // ex.: `expired` depois de `completed`) — evita cancelar um evento já pago.
    if (currentPaymentStatus === PaymentStatusEnum.APPROVED) {
      return;
    }

    event.status = EventStatus.create(newEventStatus);
    event.payment.status = PaymentStatus.create(newPaymentStatus);

    if (newPaymentStatus === PaymentStatusEnum.APPROVED) {
      event.payment.paidAt = new Date();

      // Pagamento aprovado: remove as limitações do trial e recalcula a janela
      // de acesso conforme a política do plano pago (plan.accessDays).
      if (event.isTrial) {
        event.isTrial = false;

        const plan = await this.planRepo.findById(event.payment.planId.toValue());

        if (plan?.accessDays > 0) {
          event.availableUntil = endOfDay(addDays(event.endAt, plan.accessDays));
        }
      }
    }

    await this.eventRepo.update(event);
  }
}
