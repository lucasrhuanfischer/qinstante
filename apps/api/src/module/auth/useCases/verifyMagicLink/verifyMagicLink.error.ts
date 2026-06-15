import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace VerifyMagicLinkErrors {
  export class MagicLinkInvalid extends GenericErrors.NotAuthorized {
    constructor() {
      super('Link de acesso inválido', 'MAGIC_LINK_INVALID');
    }
  }

  export class MagicLinkExpired extends GenericErrors.NotAuthorized {
    constructor() {
      super('Link de acesso expirado', 'MAGIC_LINK_EXPIRED');
    }
  }
}

export default VerifyMagicLinkErrors;
