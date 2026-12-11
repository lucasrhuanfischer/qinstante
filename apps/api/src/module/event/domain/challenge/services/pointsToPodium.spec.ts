import { pointsToPodium } from './pointsToPodium';
import { RankedGuest } from './rankChallengeGuests';

const reachedAt = new Date(Date.UTC(2026, 11, 12, 20, 0));

const rankedFrom = (points: number[]): RankedGuest[] =>
  points.map((value, index) => ({
    guestId: `guest-${index + 1}`,
    points: value,
    reachedAt,
    position: index + 1,
  }));

describe('pointsToPodium', () => {
  it('should return null while fewer than three guests scored', () => {
    expect(pointsToPodium(rankedFrom([5, 3]), 'someone-else')).toBeNull();
    expect(pointsToPodium(rankedFrom([5, 3]), 'guest-2')).toBeNull();
    expect(pointsToPodium([], 'guest-1')).toBeNull();
  });

  it.each(['guest-1', 'guest-2', 'guest-3'])('should return null for %s, already on the podium', (guestId) => {
    expect(pointsToPodium(rankedFrom([9, 7, 5, 2]), guestId)).toBeNull();
  });

  it('should return the gap to the third place plus one for a guest outside the podium', () => {
    const ranked = rankedFrom([9, 7, 5, 4, 4, 3, 3, 3, 2, 2, 2, 2]);

    expect(pointsToPodium(ranked, 'guest-12')).toBe(4);
  });

  it('should count a guest without points as zero', () => {
    expect(pointsToPodium(rankedFrom([9, 7, 5]), 'newcomer')).toBe(6);
  });

  it('should return one for a guest tied with the third place but behind on the tiebreak', () => {
    expect(pointsToPodium(rankedFrom([9, 7, 5, 5]), 'guest-4')).toBe(1);
  });
});
