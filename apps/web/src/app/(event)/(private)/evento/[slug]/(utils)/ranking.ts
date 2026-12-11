import { GuestChallengeRankingDTO, GuestRankingSelfDTO } from '@/shared/types/dtos';

export const PODIUM_SIZE = 3;

export function formatPoints(value: number) {
    return value === 1 ? '1 ponto' : `${value} pontos`;
}

export function formatShortPoints(value: number) {
    return value === 1 ? '1 pt' : `${value} pts`;
}

function formatMissing(value: number) {
    return value === 1 ? 'falta 1 para o pódio' : `faltam ${value} para o pódio`;
}

export function formatPosition(position: number | null) {
    return position ? `${position}º` : '–';
}

export function selfTitle(me: GuestRankingSelfDTO) {
    return me.position ? `Você está em ${me.position}º lugar` : 'Você ainda não pontuou';
}

export function selfDetail(me: GuestRankingSelfDTO, isFinished = false) {
    if (!me.position) {
        if (isFinished) return 'Sem pontos nos desafios';
        if (me.pointsToPodium === null) return 'Cumpra um desafio para entrar no ranking';

        const missing = formatMissing(me.pointsToPodium);
        return missing.charAt(0).toUpperCase() + missing.slice(1);
    }

    if (me.position <= PODIUM_SIZE) return `${formatPoints(me.points)} · no pódio`;
    if (me.pointsToPodium !== null && !isFinished)
        return `${formatPoints(me.points)} · ${formatMissing(me.pointsToPodium)}`;

    return formatPoints(me.points);
}

export function rankingCardText(ranking: GuestChallengeRankingDTO) {
    const isFinished = ranking.state === 'finished';

    if (!ranking.me) {
        return { title: isFinished ? 'Ranking final' : 'Ranking da festa', detail: 'Veja quem está no pódio' };
    }

    const title = selfTitle(ranking.me);

    return {
        title: isFinished ? `Ranking final · ${title}` : title,
        detail: selfDetail(ranking.me, isFinished),
    };
}

export function initials(name: string) {
    const words = name
        .replace(/[^\p{L}\s]/gu, '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 0) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

    return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
