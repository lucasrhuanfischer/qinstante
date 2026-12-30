import GenericErrors from '@/shared/core/logic/genericErrors';

export namespace FindConversionReportErrors {
  export class InvalidPeriod extends GenericErrors.InvalidParam {
    constructor() {
      super('A data final deve ser igual ou posterior à data inicial');
    }
  }

  export class PeriodTooLong extends GenericErrors.InvalidParam {
    constructor(maxDays: number) {
      super(`Escolha um período de até ${maxDays} dias`);
    }
  }
}

export default FindConversionReportErrors;
