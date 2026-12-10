import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace SkipChallengeErrors {
  export class NotActive extends GenericErrors.InvalidParam {
    constructor() {
      super('Os desafios não estão disponíveis agora.');
    }
  }

  export class GuestNotIdentified extends GenericErrors.InvalidParam {
    constructor() {
      super('Informe seu nome e telefone para participar dos desafios.');
    }
  }

  export class ChallengeNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Desafio não encontrado');
    }
  }
}

export default SkipChallengeErrors;
