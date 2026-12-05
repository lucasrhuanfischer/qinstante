const MAX_SLUG_LENGTH = 50;
const MIN_SLUG_LENGTH = 3;
const SUFFIX_LENGTH = 4;

export function slugify(value: string) {
    return value
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' e ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+/, '')
        .slice(0, MAX_SLUG_LENGTH)
        .replace(/-+$/, '');
}

export function baseSlugFromName(name: string) {
    const slug = slugify(name);
    return slug.length >= MIN_SLUG_LENGTH ? slug : slugify(`evento ${name}`);
}

export function withRandomSuffix(slug: string) {
    const suffix = Math.random()
        .toString(36)
        .slice(2, 2 + SUFFIX_LENGTH);
    const base = slug.slice(0, MAX_SLUG_LENGTH - SUFFIX_LENGTH - 1).replace(/-+$/, '');

    return `${base}-${suffix}`;
}
