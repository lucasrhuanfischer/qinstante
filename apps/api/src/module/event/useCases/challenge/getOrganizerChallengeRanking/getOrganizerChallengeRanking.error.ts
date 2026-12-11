import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace GetOrganizerChallengeRankingErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }
}

export default GetOrganizerChallengeRankingErrors;
