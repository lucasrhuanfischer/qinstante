import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindMemoryByIdErrors {
  export class MemoryNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Memória não encontrada');
    }
  }
}

export default FindMemoryByIdErrors;
