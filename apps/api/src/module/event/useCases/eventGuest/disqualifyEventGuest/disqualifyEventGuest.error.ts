import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace DisqualifyEventGuestErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Convidado não encontrado');
    }
  }
}

export default DisqualifyEventGuestErrors;
