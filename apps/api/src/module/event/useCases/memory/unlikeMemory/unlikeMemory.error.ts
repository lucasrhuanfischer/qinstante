import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace UnlikeMemoryErrors {
  export class LikesDisabled extends GenericErrors.InvalidParam {
    constructor() {
      super('As curtidas estão desativadas neste evento');
    }
  }

  export class GuestNotIdentified extends GenericErrors.InvalidParam {
    constructor() {
      super('Identifique-se para curtir as fotos');
    }
  }

  export class MemoryNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Foto não encontrada');
    }
  }
}

export default UnlikeMemoryErrors;
