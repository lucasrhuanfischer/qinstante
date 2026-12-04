import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SyncEventPaymentErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class GatewayUnavailable extends GenericErrors.BadGateway {
    constructor() {
      super('Não foi possível consultar o pagamento agora. Tente de novo em instantes.');
    }
  }
}

export default SyncEventPaymentErrors;
