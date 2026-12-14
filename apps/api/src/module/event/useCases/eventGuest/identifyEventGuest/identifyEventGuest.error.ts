import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace IdentifyEventGuestErrors {
  export class ConsentRequired extends GenericErrors.InvalidParam {
    constructor() {
      super('Para participar, marque que você concorda com o uso do seu telefone.');
    }
  }
}

export default IdentifyEventGuestErrors;
