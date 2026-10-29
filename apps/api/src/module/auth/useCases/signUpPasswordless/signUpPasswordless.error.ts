import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SignUpPasswordlessErrors {
  export class EmailAlreadyExists extends GenericErrors.Conflict {
    constructor() {
      super('Este e-mail já está cadastrado', 'EMAIL_ALREADY_EXISTS');
    }
  }

  export class SignUpDisabled extends GenericErrors.NotCreated {
    constructor() {
      super('O cadastro só com e-mail não está disponível no momento.', 'PASSWORDLESS_SIGNUP_DISABLED');
    }
  }
}

export default SignUpPasswordlessErrors;
