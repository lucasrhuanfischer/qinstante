import { ChallengeModeEnum, EventStatusEnum } from '../types/dtos';

export const EVENT_REDIRECT_SECONDS = 20;

/**
 * @note for now, we don't have use for draft/published statuses
 */
export const EVENT_TYPES = {
    // [EventStatusEnum.DRAFT]: 'Rascunho',
    [EventStatusEnum.PENDING_PAYMENT]: 'Aguardando pagamento',
    [EventStatusEnum.PUBLISHED]: 'Publicado',
    // [EventStatusEnum.IN_PROGRESS]: 'Em andamento',
    [EventStatusEnum.COMPLETED]: 'Concluído',
    [EventStatusEnum.CANCELLED]: 'Cancelado',
};

export const EVENT_STATUS_OPTIONS = Object.entries(EVENT_TYPES).map(([value, label]) => ({
    value,
    label,
}));

export const CHALLENGE_MODE_OPTIONS = [
    { value: ChallengeModeEnum.LIST, label: 'Lista de desafios' },
    { value: ChallengeModeEnum.DRAW, label: 'Sorteio, um desafio por vez' },
];

export const CHALLENGE_MODE_DESCRIPTIONS: Record<ChallengeModeEnum, string> = {
    [ChallengeModeEnum.LIST]:
        'Cada convidado vê os próximos 5 desafios sorteados para ele e escolhe qual fotografar. O último cumprido fica marcado no topo e um novo desafio entra na lista.',
    [ChallengeModeEnum.DRAW]:
        'Cada convidado recebe um desafio por vez, em ordem sorteada, e pode pular para o próximo se não conseguir cumprir.',
};
