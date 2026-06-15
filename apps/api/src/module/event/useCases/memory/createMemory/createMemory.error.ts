import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace CreateMemoryErrors {
  export class TrialMemoryLimitReached extends GenericErrors.NotCreated {
    constructor(limit: number) {
      super(`Limite de ${limit} memórias do trial atingido`, 'TRIAL_MEMORY_LIMIT_REACHED');
    }
  }
}

export default CreateMemoryErrors;
