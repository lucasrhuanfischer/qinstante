import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace RedeemCouponErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Cupom não encontrado');
    }
  }

  export class Disabled extends GenericErrors.InvalidParam {
    constructor() {
      super('Este cupom não está mais disponível');
    }
  }

  export class Expired extends GenericErrors.InvalidParam {
    constructor() {
      super('Este cupom expirou');
    }
  }

  export class UsageLimitReached extends GenericErrors.InvalidParam {
    constructor() {
      super('Este cupom atingiu o limite de usos');
    }
  }

  export class AlreadyUsedByUser extends GenericErrors.InvalidParam {
    constructor() {
      super('Você já usou este cupom');
    }
  }
}

export default RedeemCouponErrors;
