// A API anexa "-N" quando o link já existe e aceita no máximo 50 caracteres: a base fica com folga para o sufixo.
const SLUG_MAX_LENGTH = 40;
const SLUG_MIN_LENGTH = 3;
const SLUG_FALLBACK = 'evento';

export function slugify(value: string): string {
    const slug = value
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' e ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, SLUG_MAX_LENGTH)
        .replace(/-+$/g, '');

    if (slug.length >= SLUG_MIN_LENGTH) return slug;

    return slug ? `${slug}-${SLUG_FALLBACK}` : SLUG_FALLBACK;
}
