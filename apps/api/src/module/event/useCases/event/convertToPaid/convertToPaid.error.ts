import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace ConvertToPaidErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class EventNotConvertible extends GenericErrors.InvalidParam {
    constructor() {
      super('Este evento já foi publicado ou não é um evento de teste.', 'EVENT_NOT_CONVERTIBLE');
    }
  }

  export class PlanNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Plano não encontrado');
    }
  }
}

export default ConvertToPaidErrors;
