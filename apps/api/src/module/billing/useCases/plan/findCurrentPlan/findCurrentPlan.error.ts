import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindCurrentPlanErrors {
  export class PlanNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Nenhum plano disponível no momento');
    }
  }
}

export default FindCurrentPlanErrors;
