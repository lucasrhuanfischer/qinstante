import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace ListMemoriesErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }
}

export default ListMemoriesErrors;
