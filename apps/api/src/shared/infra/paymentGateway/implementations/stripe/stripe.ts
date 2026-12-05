import { addMinutes } from 'date-fns';
import Stripe from 'stripe';

import {
  CreatePaymentLinkRequest,
  CreatePaymentLinkResponse,
  IPaymentGateway,
  PaymentLinkStatus,
} from '../../paymentGateway.interface';

const ONE_DAY_IN_MINUTES = 23 * 60 + 59;

const replaceEventId = (value: string, event: CreatePaymentLinkRequest['event']) =>
  event?.id ? value.replace('{eventId}', event.id.toValue()) : value;

export const buildSuccessUrl = (event: CreatePaymentLinkRequest['event'], successPath?: string) => {
  const configuredUrl = process.env.SUCCESS_EVENT_PAYMENT_URL;

  if (!configuredUrl) {
    throw new Error('SUCCESS_EVENT_PAYMENT_URL is not set');
  }

  if (!successPath) {
    return replaceEventId(configuredUrl, event);
  }

  // Only a path is accepted from the caller so the redirect never leaves the configured origin.
  const path = `/${replaceEventId(successPath, event).replace(/^\/+/, '')}`;

  return `${new URL(configuredUrl).origin}${path}`;
};

export class StripePaymentGateway implements IPaymentGateway {
  private stripe: Stripe;

  constructor() {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY is not set');
    }

    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }

  async createPaymentLink({
    amount,
    event,
    successPath,
  }: CreatePaymentLinkRequest): Promise<CreatePaymentLinkResponse> {
    const successUrl = buildSuccessUrl(event, successPath);

    const session = await this.stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: 'BRL',
            product_data: {
              name: `Pagamento do Evento: ${event.name}`,
              description: `Pagamento para ativação do evento: ${event.name}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      locale: 'pt-BR',
      // Cartão de crédito (PIX pode ser adicionado depois se necessário)
      payment_method_types: ['card'],
      success_url: successUrl,
      expires_at: Math.floor(addMinutes(new Date(), ONE_DAY_IN_MINUTES).getTime() / 1000),
      metadata: {
        eventId: event.id.toValue(),
      },
    });

    return { integratorId: session.id, paymentUrl: session.url };
  }

  async getPaymentLinkStatus(integratorId: string): Promise<PaymentLinkStatus> {
    const session = await this.stripe.checkout.sessions.retrieve(integratorId);

    if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') {
      return 'paid';
    }

    return session.status === 'expired' ? 'expired' : 'unpaid';
  }
}
