import { addDays, subDays } from 'date-fns';

import Coupon from './coupon';

import GenericErrors from '@/shared/core/logic/genericErrors';

describe('Coupon', () => {
  const make = (overrides = {}) => Coupon.create({ code: 'promo10', discountAmount: 1000, ...overrides });

  it('should normalize the code to upper case', () => {
    expect(make({ code: '  promo10 ' }).code).toBe('PROMO10');
  });

  it.each([
    { code: 'ab' },
    { code: 'com espaço' },
    { discountAmount: 0 },
    { discountAmount: 10.5 },
    { maxUses: 0 },
  ])('should reject invalid props %o', (overrides) => {
    expect(() => make(overrides)).toThrow(GenericErrors.InvalidParam);
  });

  it('should subtract the discount from the price', () => {
    expect(make({ discountAmount: 5000 }).applyTo(14990)).toBe(9990);
  });

  it('should make it free when the discount covers the price', () => {
    expect(make({ discountAmount: 20000 }).applyTo(14990)).toBe(0);
  });

  it('should make it free when the remaining amount is below the gateway minimum', () => {
    expect(make({ discountAmount: 14960 }).applyTo(14990)).toBe(0);
    expect(make({ discountAmount: 14940 }).applyTo(14990)).toBe(50);
  });

  it('should tell whether it is expired', () => {
    expect(make().isExpired()).toBe(false);
    expect(make({ expiresAt: addDays(new Date(), 1) }).isExpired()).toBe(false);
    expect(make({ expiresAt: subDays(new Date(), 1) }).isExpired()).toBe(true);
  });
});
