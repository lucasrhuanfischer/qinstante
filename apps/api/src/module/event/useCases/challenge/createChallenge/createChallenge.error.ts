import { MAX_CHALLENGES_PER_EVENT } from '@/module/event/domain/challenge/challenge.consts';
import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace CreateChallengeErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class LimitReached extends GenericErrors.InvalidParam {
    constructor() {
      super(`Cada evento pode ter no máximo ${MAX_CHALLENGES_PER_EVENT} desafios.`);
    }
  }
}

export default CreateChallengeErrors;
