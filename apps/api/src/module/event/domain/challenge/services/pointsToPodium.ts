import { RankedGuest } from './rankChallengeGuests';

import { GUEST_RANKING_PODIUM_SIZE } from '../challenge.consts';

export function pointsToPodium(ranked: RankedGuest[], guestId: string): number | null {
  if (ranked.length < GUEST_RANKING_PODIUM_SIZE) return null;

  const entry = ranked.find((guest) => guest.guestId === guestId);
  if (entry && entry.position <= GUEST_RANKING_PODIUM_SIZE) return null;

  // Ties are broken by who reached the score first, so matching the last podium spot is not enough.
  return ranked[GUEST_RANKING_PODIUM_SIZE - 1].points - (entry?.points ?? 0) + 1;
}
