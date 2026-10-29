import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace CreateMemoryErrors {
  export class TrialMemoryLimitReached extends GenericErrors.NotCreated {
    constructor(limit: number) {
      super(`Este evento de teste já recebeu o limite de ${limit} fotos.`, 'TRIAL_MEMORY_LIMIT_REACHED');
    }
  }
}

export default CreateMemoryErrors;
