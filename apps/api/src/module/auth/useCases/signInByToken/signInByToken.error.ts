import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SignInByTokenErrors {
  export class InvalidToken extends GenericErrors.NotAuthorized {
    constructor() {
      super('Token de acesso inválido ou expirado');
    }
  }

  export class TrialAccessExpired extends GenericErrors.NotAuthorized {
    constructor() {
      super('O período de acesso do evento trial expirou', 'TRIAL_ACCESS_EXPIRED');
    }
  }
}

export default SignInByTokenErrors;
