import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateEventConfigErrors {
  export class NotFound extends GenericErrors.NotFound {
    constructor() {
      super('Configuração do evento não encontrada');
    }
  }
}

export default UpdateEventConfigErrors;
