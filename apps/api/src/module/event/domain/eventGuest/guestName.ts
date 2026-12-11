import ValueObject from '@/shared/core/domain/ValueObject';
import GenericErrors from '@/shared/core/logic/genericErrors';

export interface GuestNameProps {
  value: string;
}

const MIN_LENGTH = 2;
const MAX_LENGTH = 60;

export default class GuestName extends ValueObject<GuestNameProps> {
  private constructor(props: GuestNameProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  get normalized(): string {
    return this.props.value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  }

  get publicName(): string {
    const words = this.props.value.split(' ');

    if (words.length === 1) return words[0];

    const initial = words[words.length - 1].charAt(0).toLocaleUpperCase('pt-BR');

    return `${words[0]} ${initial}.`;
  }

  public matches(other: GuestName): boolean {
    return this.normalized === other.normalized;
  }

  public static create(raw: string | null | undefined): GuestName {
    const value = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';

    if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) {
      throw new GenericErrors.InvalidParam(`Informe seu nome com ${MIN_LENGTH} a ${MAX_LENGTH} letras.`);
    }

    return new GuestName({ value });
  }
}
