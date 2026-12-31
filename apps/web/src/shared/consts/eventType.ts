import { EventTypeEnum } from '../types/dtos';

export const EVENT_TYPE_PARAM = 'tipo';

interface EventTypeOption {
    value: EventTypeEnum;
    label: string;
    slug: string;
    namePlaceholder: string;
    prizePlaceholder: string;
}

export const EVENT_TYPE_OPTIONS: EventTypeOption[] = [
    {
        value: EventTypeEnum.WEDDING,
        label: 'Casamento',
        slug: 'casamento',
        namePlaceholder: 'Ex.: Casamento Ana & João',
        prizePlaceholder: 'O vencedor leva uma garrafa de espumante!',
    },
    {
        value: EventTypeEnum.BIRTHDAY,
        label: 'Aniversário',
        slug: 'aniversario',
        namePlaceholder: 'Ex.: Bia faz 30',
        prizePlaceholder: 'O vencedor leva o primeiro pedaço do próximo bolo!',
    },
    {
        value: EventTypeEnum.FIFTEENTH_BIRTHDAY,
        label: '15 anos',
        slug: '15-anos',
        namePlaceholder: 'Ex.: 15 anos da Lara',
        prizePlaceholder: 'O vencedor escolhe a próxima música!',
    },
    {
        value: EventTypeEnum.CORPORATE,
        label: 'Corporativo',
        slug: 'corporativo',
        namePlaceholder: 'Ex.: Convenção anual',
        prizePlaceholder: 'O vencedor leva um vale-presente!',
    },
    {
        value: EventTypeEnum.OTHER,
        label: 'Outro evento',
        slug: 'outro',
        namePlaceholder: 'Ex.: Festa da Marina',
        prizePlaceholder: 'O vencedor leva uma lembrança especial!',
    },
];

export function findEventTypeOption(type?: EventTypeEnum) {
    return EVENT_TYPE_OPTIONS.find(option => option.value === type);
}

export function eventTypeFromSlug(slug: string | null) {
    return EVENT_TYPE_OPTIONS.find(option => option.slug === slug)?.value;
}

export function createEventHref(type?: EventTypeEnum) {
    const slug = findEventTypeOption(type)?.slug;
    return slug ? `/criar-evento?${EVENT_TYPE_PARAM}=${slug}` : '/criar-evento';
}
