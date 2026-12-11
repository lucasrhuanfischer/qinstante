import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace IdentifyEventGuestErrors {
  export class ConsentRequired extends GenericErrors.InvalidParam {
    constructor() {
      super('Para participar, marque que você concorda com o uso do seu telefone.');
    }
  }

  export class NameMismatch extends GenericErrors.Conflict {
    constructor() {
      super('Este telefone já está participando com outro nome. Confira como você escreveu seu nome.');
    }
  }

  export class TooManyAttempts extends GenericErrors.TooManyRequests {
    constructor() {
      super('Muitas tentativas com este telefone. Aguarde 15 minutos e tente de novo.');
    }
  }
}

export default IdentifyEventGuestErrors;
