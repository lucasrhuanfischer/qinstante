import { rankChallengeGuests } from './rankChallengeGuests';

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 12, 20, minutes));

describe('rankChallengeGuests', () => {
  it('should return an empty ranking without completions', () => {
    expect(rankChallengeGuests([])).toEqual([]);
  });

  it('should count one point per completion and order by points', () => {
    const ranked = rankChallengeGuests([
      { guestId: 'a', challengeId: '1', doneAt: at(1) },
      { guestId: 'b', challengeId: '1', doneAt: at(2) },
      { guestId: 'b', challengeId: '2', doneAt: at(3) },
    ]);

    expect(ranked).toEqual([
      { guestId: 'b', points: 2, reachedAt: at(3), position: 1 },
      { guestId: 'a', points: 1, reachedAt: at(1), position: 2 },
    ]);
  });

  it('should break a tie with whoever reached the score first', () => {
    const ranked = rankChallengeGuests([
      { guestId: 'late', challengeId: '1', doneAt: at(1) },
      { guestId: 'late', challengeId: '2', doneAt: at(30) },
      { guestId: 'early', challengeId: '1', doneAt: at(5) },
      { guestId: 'early', challengeId: '2', doneAt: at(10) },
    ]);

    expect(ranked.map((guest) => guest.guestId)).toEqual(['early', 'late']);
    expect(ranked[0].reachedAt).toEqual(at(10));
  });

  it('should order a full tie by guest id so the order is stable', () => {
    const ranked = rankChallengeGuests([
      { guestId: 'b', challengeId: '1', doneAt: at(1) },
      { guestId: 'a', challengeId: '1', doneAt: at(1) },
    ]);

    expect(ranked.map((guest) => [guest.guestId, guest.position])).toEqual([
      ['a', 1],
      ['b', 2],
    ]);
  });
});
