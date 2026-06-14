import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace RefreshErrors {
  export class UserNotFound extends GenericErrors.NotFound {
    constructor() {
      super(`Usuário não encontrado`);
    }
  }
}

export default RefreshErrors;
