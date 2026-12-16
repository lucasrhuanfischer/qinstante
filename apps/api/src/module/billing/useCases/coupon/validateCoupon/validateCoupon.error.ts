import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace ValidateCouponErrors {
  export class PlanNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Plano não encontrado');
    }
  }
}

export default ValidateCouponErrors;
