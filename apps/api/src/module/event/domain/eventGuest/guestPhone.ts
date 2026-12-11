import ValueObject from '@/shared/core/domain/ValueObject';
import GenericErrors from '@/shared/core/logic/genericErrors';

export interface GuestPhoneProps {
  value: string;
}

const INVALID_PHONE_MESSAGE = 'Informe um telefone com DDD, como (11) 98888-7777.';

const BRAZIL_COUNTRY_CODE = '55';

export default class GuestPhone extends ValueObject<GuestPhoneProps> {
  private constructor(props: GuestPhoneProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  private static normalize(raw: string): string {
    let digits = raw.replace(/\D/g, '');

    if ((digits.length === 12 || digits.length === 13) && digits.startsWith(BRAZIL_COUNTRY_CODE)) {
      digits = digits.slice(BRAZIL_COUNTRY_CODE.length);
    }

    if ((digits.length === 11 || digits.length === 12) && digits.startsWith('0')) {
      digits = digits.slice(1);
    }

    return digits;
  }

  private static isValid(digits: string): boolean {
    return /^[1-9][1-9]\d{8,9}$/.test(digits);
  }

  public static create(raw: string | null | undefined): GuestPhone {
    if (typeof raw !== 'string') {
      throw new GenericErrors.InvalidParam(INVALID_PHONE_MESSAGE);
    }

    const digits = this.normalize(raw);

    if (!this.isValid(digits)) {
      throw new GenericErrors.InvalidParam(INVALID_PHONE_MESSAGE);
    }

    return new GuestPhone({ value: digits });
  }
}
