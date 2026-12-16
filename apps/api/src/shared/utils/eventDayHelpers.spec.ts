import { endOfEventDay, startOfEventDay } from './eventDayHelpers';

describe('eventDayHelpers', () => {
  it('ends the day at 23:59:59.999 in Brasília for a date sent at Brasília midnight', () => {
    expect(endOfEventDay(new Date('2026-12-15T03:00:00.000Z')).toISOString()).toBe('2026-12-16T02:59:59.999Z');
  });

  it('keeps the same Brasília day for a date sent at the end of that day', () => {
    expect(endOfEventDay(new Date('2026-12-16T02:59:59.999Z')).toISOString()).toBe('2026-12-16T02:59:59.999Z');
  });

  it('reads an end date stored at UTC end of day as the Brasília day it falls on', () => {
    expect(endOfEventDay(new Date('2026-12-15T23:59:59.999Z')).toISOString()).toBe('2026-12-16T02:59:59.999Z');
  });

  it('starts the day at Brasília midnight', () => {
    expect(startOfEventDay(new Date('2026-12-13T15:00:00.000Z')).toISOString()).toBe(
      '2026-12-13T03:00:00.000Z',
    );
    expect(startOfEventDay(new Date('2026-12-16T02:59:59.999Z')).toISOString()).toBe(
      '2026-12-15T03:00:00.000Z',
    );
  });

  it('accepts ISO strings', () => {
    expect(endOfEventDay('2026-12-15T03:00:00.000Z').toISOString()).toBe('2026-12-16T02:59:59.999Z');
  });
});
