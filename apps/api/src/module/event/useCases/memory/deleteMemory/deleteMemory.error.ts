import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace DeleteMemoryErrors {
  export class MemoryNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Memória não encontrada');
    }
  }
}

export default DeleteMemoryErrors;
