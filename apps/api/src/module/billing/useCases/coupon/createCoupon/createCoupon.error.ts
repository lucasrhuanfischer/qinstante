import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace CreateCouponErrors {
  export class CodeAlreadyInUse extends GenericErrors.Conflict {
    constructor(code: string) {
      super(`Já existe um cupom com o código ${code}`);
    }
  }
}

export default CreateCouponErrors;
