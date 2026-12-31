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

  export class TermsNotAccepted extends GenericErrors.InvalidParam {
    constructor() {
      super(
        'Aceite os Termos de uso e a Política de privacidade para continuar. Se a opção não aparecer, atualize a página.',
      );
    }
  }

  export class InvalidEventDaysRange extends GenericErrors.InvalidParam {
    constructor(daysRange: number) {
      super(`O evento deve ter no máximo ${daysRange} dias de duração`);
    }
  }
}

export default CreateEventErrors;
