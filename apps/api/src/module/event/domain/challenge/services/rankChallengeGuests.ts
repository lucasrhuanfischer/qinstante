export interface ChallengeCompletion {
  guestId: string;
  challengeId: string;
  doneAt: Date;
}

export interface RankedGuest {
  guestId: string;
  points: number;
  reachedAt: Date;
  position: number;
}

export function rankChallengeGuests(completions: ChallengeCompletion[]): RankedGuest[] {
  const byGuest = new Map<string, { points: number; reachedAt: Date }>();

  for (const { guestId, doneAt } of completions) {
    const current = byGuest.get(guestId);

    if (!current) {
      byGuest.set(guestId, { points: 1, reachedAt: doneAt });
      continue;
    }

    current.points += 1;
    if (doneAt > current.reachedAt) current.reachedAt = doneAt;
  }

  return [...byGuest.entries()]
    .map(([guestId, { points, reachedAt }]) => ({ guestId, points, reachedAt }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.reachedAt.getTime() - b.reachedAt.getTime() ||
        a.guestId.localeCompare(b.guestId),
    )
    .map((guest, index) => ({ ...guest, position: index + 1 }));
}
