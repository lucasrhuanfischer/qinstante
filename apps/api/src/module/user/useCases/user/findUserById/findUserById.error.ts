import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindUserByIdErrors {
  export class NotFoundError extends GenericErrors.NotFound {
    constructor() {
      super('Usuário não encontrado');
    }
  }
}

export default FindUserByIdErrors;
