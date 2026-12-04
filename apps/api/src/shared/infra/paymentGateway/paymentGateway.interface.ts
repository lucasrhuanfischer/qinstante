import Event from '@/module/event/domain/event/event';

export interface CreatePaymentLinkRequest {
  /** amount in cents */
  amount: number;
  event: Event;
  /** path on the configured success URL origin; `{eventId}` is replaced */
  successPath?: string;
}

export interface CreatePaymentLinkResponse {
  integratorId: string;
  paymentUrl: string;
}

export interface IPaymentGateway {
  createPaymentLink(request: CreatePaymentLinkRequest): Promise<CreatePaymentLinkResponse>;
}

export const IPaymentGatewaySymbol = Symbol('IPaymentGateway');
