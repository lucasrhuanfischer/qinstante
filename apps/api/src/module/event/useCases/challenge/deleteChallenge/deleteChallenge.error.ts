import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace DeleteChallengeErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class ChallengeNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Desafio não encontrado');
    }
  }
}

export default DeleteChallengeErrors;
