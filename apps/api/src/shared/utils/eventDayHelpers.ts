// Event days follow the Brazilian calendar no matter where the API runs: the production container runs in UTC,
// so date-fns startOfDay/endOfDay would cut the last day of an event at 21h in Brasília.
export const EVENT_TIME_ZONE = 'America/Sao_Paulo';

const zonedPartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: EVENT_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function getZonedParts(date: Date) {
  const parts = Object.fromEntries(
    zonedPartsFormatter.formatToParts(date).map(({ type, value }) => [type, Number(value)]),
  );

  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

function getZoneOffsetMs(date: Date): number {
  const { year, month, day, hour, minute, second } = getZonedParts(date);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);

  return wallClockAsUtc - Math.floor(date.getTime() / 1000) * 1000;
}

function atEventDayTime(date: Date | string | number, hours: [number, number, number, number]): Date {
  const { year, month, day } = getZonedParts(new Date(date));
  const wallClockAsUtc = Date.UTC(year, month - 1, day, ...hours);

  return new Date(wallClockAsUtc - getZoneOffsetMs(new Date(wallClockAsUtc)));
}

export function startOfEventDay(date: Date | string | number): Date {
  return atEventDayTime(date, [0, 0, 0, 0]);
}

export function endOfEventDay(date: Date | string | number): Date {
  return atEventDayTime(date, [23, 59, 59, 999]);
}
