import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UpdateBulkMemoryErrors {
  export class MaxMemoryIdsToUpdateExceeded extends GenericErrors.InvalidParam {
    constructor(maxMemoryIdsToUpdate: number) {
      super(`Você pode atualizar no máximo ${maxMemoryIdsToUpdate} memórias por vez`);
    }
  }

  export class MemoriesNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Algumas memórias não foram encontradas, atualize a página e tente novamente');
    }
  }
}

export default UpdateBulkMemoryErrors;
