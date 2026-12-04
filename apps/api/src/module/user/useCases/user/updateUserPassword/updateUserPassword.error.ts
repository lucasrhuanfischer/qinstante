import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateUserPasswordErrors {
  export class NotFoundError extends GenericErrors.NotFound {
    constructor() {
      super('Usuário não encontrado');
    }
  }
}

export default UpdateUserPasswordErrors;
