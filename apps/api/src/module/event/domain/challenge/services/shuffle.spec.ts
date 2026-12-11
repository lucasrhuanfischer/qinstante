import { shuffle } from './shuffle';

describe('shuffle', () => {
  it('should follow the random source', () => {
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });

  it('should keep every item exactly once and not mutate the input', () => {
    const items = Array.from({ length: 20 }, (_, index) => index);

    const result = shuffle(items);

    expect([...result].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual(Array.from({ length: 20 }, (_, index) => index));
  });
});
