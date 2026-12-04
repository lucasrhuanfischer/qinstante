import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace DeleteUserErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Usuário não encontrado');
    }
  }

  export class CannotDeleteSelf extends GenericErrors.InvalidParam {
    constructor() {
      super('Você não pode excluir a sua própria conta');
    }
  }
}

export default DeleteUserErrors;
