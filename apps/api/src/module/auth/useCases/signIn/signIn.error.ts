import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SignInErrors {
  export class InvalidCredentials extends GenericErrors.NotAuthorized {
    constructor() {
      super(`E-mail ou senha inválidos`);
    }
  }
}

export default SignInErrors;
