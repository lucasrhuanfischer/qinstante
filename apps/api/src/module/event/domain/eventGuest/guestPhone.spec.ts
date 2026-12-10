import GuestPhone from './guestPhone';

import GenericErrors from '@/shared/core/logic/genericErrors';

describe('GuestPhone', () => {
  it.each([
    ['(11) 98888-7777', '11988887777'],
    ['11 3333-4444', '1133334444'],
    ['+55 (11) 98888-7777', '11988887777'],
    ['55 11 3333-4444', '1133334444'],
    ['011 98888-7777', '11988887777'],
    ['011 3333-4444', '1133334444'],
    ['(55) 98888-7777', '55988887777'],
  ])('should normalize %s to %s', (raw, expected) => {
    expect(GuestPhone.create(raw).value).toBe(expected);
  });

  it.each(['98888-777', '123456789', '(11) 98888-77771', '1098888777', '0198888777', '', 'abc'])(
    'should reject %s',
    (raw) => {
      expect(() => GuestPhone.create(raw)).toThrow(GenericErrors.InvalidParam);
    },
  );

  it('should reject null and undefined', () => {
    expect(() => GuestPhone.create(null)).toThrow(GenericErrors.InvalidParam);
    expect(() => GuestPhone.create(undefined)).toThrow(GenericErrors.InvalidParam);
  });

  it('should treat masks of the same number as equal', () => {
    expect(GuestPhone.create('(11) 98888-7777').equals(GuestPhone.create('+55 11988887777'))).toBe(true);
  });
});
