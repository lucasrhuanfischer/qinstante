import ValueObject from '@/shared/core/domain/ValueObject';
import GenericErrors from '@/shared/core/logic/genericErrors';
import Guard from '@/shared/core/logic/guard';

export const EVENT_SLUG_MIN_LENGTH = 3;
export const EVENT_SLUG_MAX_LENGTH = 50;

export interface EventSlugProps {
  value: string;
}

export default class EventSlug extends ValueObject<EventSlugProps> {
  private constructor(props: EventSlugProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  private static isValidSlug(slug: string): boolean {
    if (!this.isValidLength(slug)) {
      throw new GenericErrors.InvalidParam('Link de acesso do evento deve ter entre 3 e 50 caracteres');
    }

    // Verifica se contém apenas caracteres válidos para URL:
    // - Letras minúsculas e maiúsculas (a-z, A-Z)
    // - Números (0-9)
    // - Hífens (-)
    // - Underscores (_)
    // - Não pode começar ou terminar com hífen ou underscore
    const slugRegex = /^[a-zA-Z0-9][a-zA-Z0-9_-]*[a-zA-Z0-9]$/;

    return slugRegex.test(slug);
  }

  private static isValidLength(slug: string): boolean {
    return slug.length >= EVENT_SLUG_MIN_LENGTH && slug.length <= EVENT_SLUG_MAX_LENGTH;
  }

  private static format(slug: string): string {
    return slug.trim().toLowerCase().replace(/ /g, '-');
  }

  public static create(slug: string | null): EventSlug {
    const guardedProps = Guard.againstNullOrUndefined(slug, 'link de acesso');

    if (!guardedProps.succeeded) {
      throw new GenericErrors.InvalidParam(guardedProps.message);
    }

    const formattedSlug = this.format(slug);

    if (!this.isValidSlug(formattedSlug)) {
      throw new GenericErrors.InvalidParam('Link de acesso do evento inválido');
    }

    return new EventSlug({ value: formattedSlug });
  }
}
