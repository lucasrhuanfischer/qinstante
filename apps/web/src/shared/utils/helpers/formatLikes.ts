export function formatLikeCount(count: number) {
    return count === 1 ? '1 curtida' : `${count} curtidas`;
}

export function formatLikes(count: number, emptyLabel = 'Seja o primeiro a curtir') {
    return count > 0 ? formatLikeCount(count) : emptyLabel;
}
