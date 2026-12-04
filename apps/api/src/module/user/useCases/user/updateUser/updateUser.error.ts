import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateUserErrors {
  export class NotFoundError extends GenericErrors.NotFound {
    constructor() {
      super(`Usuário não encontrado`);
    }
  }

  export class EmailAlreadyInUse extends GenericErrors.Conflict {
    constructor(email: string) {
      super(`E-mail já em uso: ${email}`);
    }
  }

  export class CannotChangeOwnType extends GenericErrors.InvalidParam {
    constructor() {
      super('Você não pode alterar o seu próprio tipo de usuário');
    }
  }
}

export default UpdateUserErrors;
