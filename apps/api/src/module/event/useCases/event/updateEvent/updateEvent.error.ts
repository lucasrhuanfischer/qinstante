import EventSlug from '@/module/event/domain/event/eventSlug';
import EventStatus from '@/module/event/domain/event/eventStatus';
import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateEventErrors {
  export class NotFoundError extends GenericErrors.NotFound {
    constructor() {
      super(`Evento não encontrado`);
    }
  }

  export class InvalidParam extends GenericErrors.InvalidParam {
    constructor(status: EventStatus) {
      super(`Evento com status "${status.friendlyName}" não pode ser atualizado`);
    }
  }

  export class SlugAlreadyInUse extends GenericErrors.InvalidParam {
    constructor(slug: EventSlug) {
      super(`Link de acesso do evento já em uso: ${slug.value}`);
    }
  }

  export class SlugChangeNotAllowed extends GenericErrors.InvalidParam {
    constructor() {
      super(
        'O link de acesso não pode ser alterado depois que o evento é criado. Fale com o suporte se precisar trocá-lo.',
      );
    }
  }

  export class InvalidEventDaysRange extends GenericErrors.InvalidParam {
    constructor(daysRange: number) {
      super(`O evento deve ter no máximo ${daysRange} dias de duração`);
    }
  }

  export class UserNotFound extends GenericErrors.NotFound {
    constructor() {
      super(`Usuário não encontrado`);
    }
  }

  export class InvalidAvailableUntil extends GenericErrors.InvalidParam {
    constructor() {
      super(`A data de disponibilidade não pode ser anterior ao dia final do evento`);
    }
  }
}

export default UpdateEventErrors;
