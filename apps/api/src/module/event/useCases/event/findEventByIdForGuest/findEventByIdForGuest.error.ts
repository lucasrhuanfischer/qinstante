import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindEventByIdForGuestErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }
}

export default FindEventByIdForGuestErrors;
