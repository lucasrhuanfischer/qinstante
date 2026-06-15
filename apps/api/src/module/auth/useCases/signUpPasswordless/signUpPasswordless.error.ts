import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SignUpPasswordlessErrors {
  export class EmailAlreadyExists extends GenericErrors.Conflict {
    constructor() {
      super('Este e-mail já está cadastrado', 'EMAIL_ALREADY_EXISTS');
    }
  }
}

export default SignUpPasswordlessErrors;
