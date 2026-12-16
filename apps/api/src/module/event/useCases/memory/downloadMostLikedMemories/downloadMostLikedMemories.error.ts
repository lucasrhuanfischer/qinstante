import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace DownloadMostLikedMemoriesErrors {
  export class EventNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Evento não encontrado');
    }
  }

  export class LikesDisabled extends GenericErrors.InvalidParam {
    constructor() {
      super('As curtidas estão desativadas neste evento');
    }
  }

  export class NoLikedMemories extends GenericErrors.InvalidParam {
    constructor() {
      super('Ainda não há fotos curtidas');
    }
  }
}

export default DownloadMostLikedMemoriesErrors;
