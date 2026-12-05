import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindEventPlanErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Nenhum plano de evento disponível no momento');
    }
  }
}

export default FindEventPlanErrors;
