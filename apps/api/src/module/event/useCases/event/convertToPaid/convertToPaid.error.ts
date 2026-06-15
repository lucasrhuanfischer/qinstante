import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace ConvertToPaidErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class NotEventOwner extends GenericErrors.NotAuthorized {
    constructor() {
      super('Você não tem permissão para converter este evento');
    }
  }

  export class PlanNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Plano não encontrado');
    }
  }
}

export default ConvertToPaidErrors;
