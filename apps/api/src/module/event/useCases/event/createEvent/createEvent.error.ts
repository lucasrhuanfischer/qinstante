import EventSlug from '@/module/event/domain/event/eventSlug';
import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace CreateEventErrors {
  export class UserNotFound extends GenericErrors.NotFound {
    constructor() {
      super(`Usuário não encontrado`);
    }
  }

  export class SlugAlreadyInUse extends GenericErrors.InvalidParam {
    constructor(slug: EventSlug) {
      super(`Link de acesso do evento já em uso: ${slug.value}`);
    }
  }

  export class InvalidEventDaysRange extends GenericErrors.InvalidParam {
    constructor(daysRange: number) {
      super(`O evento deve ter no máximo ${daysRange} dias de duração`);
    }
  }

  export class TrialMaxDurationExceeded extends GenericErrors.InvalidParam {
    constructor(maxDays: number) {
      super(`O evento trial deve ter no máximo ${maxDays} dias de duração`, 'TRIAL_MAX_DURATION_EXCEEDED');
    }
  }

  export class TrialWeeklyLimitReached extends GenericErrors.NotCreated {
    constructor(days: number) {
      super(`Você já criou um evento de teste nos últimos ${days} dias.`, 'TRIAL_WEEKLY_LIMIT_REACHED');
    }
  }
}

export default CreateEventErrors;
