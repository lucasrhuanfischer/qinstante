import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindEventByIdForGuestErrors {
  export class TrialAccessExpired extends GenericErrors.NotAuthorized {
    constructor() {
      super('O período de acesso do evento trial expirou', 'TRIAL_ACCESS_EXPIRED');
    }
  }
}

export default FindEventByIdForGuestErrors;
