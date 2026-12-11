import GuestName from './guestName';

import GenericErrors from '@/shared/core/logic/genericErrors';

describe('GuestName', () => {
  it('should trim and collapse inner spaces', () => {
    expect(GuestName.create('  Ana   Souza  ').value).toBe('Ana Souza');
  });

  it('should accept the length limits', () => {
    expect(GuestName.create('Al').value).toBe('Al');
    expect(GuestName.create('a'.repeat(60)).value).toHaveLength(60);
  });

  it.each(['A', '   ', ' a ', 'a'.repeat(61), '', null, undefined])('should reject %p', (raw) => {
    expect(() => GuestName.create(raw)).toThrow(GenericErrors.InvalidParam);
  });

  it('should match ignoring accents, case and extra spaces', () => {
    expect(GuestName.create('  JOSÉ  da silva').matches(GuestName.create('jose da silva'))).toBe(true);
    expect(GuestName.create('Conceição').matches(GuestName.create('conceicao'))).toBe(true);
  });

  it('should not match a different name', () => {
    expect(GuestName.create('Ana Souza').matches(GuestName.create('Ana Sousa'))).toBe(false);
  });

  it.each([
    ['Ana Souza', 'Ana S.'],
    ['Bruno', 'Bruno'],
    ['ana de souza', 'ana S.'],
    ['Ana Évora', 'Ana É.'],
    ['  Carla   Maria  Lima ', 'Carla L.'],
  ])('should expose %p publicly as %p', (raw, expected) => {
    expect(GuestName.create(raw).publicName).toBe(expected);
  });
});
