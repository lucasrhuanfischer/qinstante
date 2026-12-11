import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace ListMemoriesErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class GuestNotIdentified extends GenericErrors.InvalidParam {
    constructor() {
      super('Identifique-se para ver as suas fotos');
    }
  }
}

export default ListMemoriesErrors;
