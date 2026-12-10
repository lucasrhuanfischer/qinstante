import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateMemoryErrors {
  export class MemoryNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Memória não encontrada');
    }
  }
}

export default UpdateMemoryErrors;
