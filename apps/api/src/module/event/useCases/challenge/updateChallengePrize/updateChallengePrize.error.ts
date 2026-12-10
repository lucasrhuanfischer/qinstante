import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateChallengePrizeErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }
}

export default UpdateChallengePrizeErrors;
