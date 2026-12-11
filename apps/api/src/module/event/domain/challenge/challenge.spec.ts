import { faker } from '@faker-js/faker';

import Challenge from './challenge';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('Challenge', () => {
  const eventId = UniqueEntityID.create(faker.string.uuid());

  it('should trim and collapse inner spaces', () => {
    expect(Challenge.create({ eventId, title: '  Tire  uma   foto  ' }).title).toBe('Tire uma foto');
  });

  it('should accept the length limits', () => {
    expect(Challenge.create({ eventId, title: 'abc' }).title).toBe('abc');
    expect(Challenge.create({ eventId, title: 'a'.repeat(120) }).title).toHaveLength(120);
  });

  it.each(['ab', '     ', '  a  ', 'a'.repeat(121), ''])('should reject %p', (title) => {
    expect(() => Challenge.create({ eventId, title })).toThrow(
      new GenericErrors.InvalidParam('O desafio deve ter de 3 a 120 caracteres.'),
    );
  });

  it('should reject a missing title', () => {
    expect(() => Challenge.create({ eventId, title: undefined })).toThrow(GenericErrors.InvalidParam);
  });

  it('should rename with the same rules', () => {
    const challenge = Challenge.create({ eventId, title: 'Tire uma foto' });

    challenge.rename('  Outro   desafio ');
    expect(challenge.title).toBe('Outro desafio');

    expect(() => challenge.rename('ab')).toThrow(GenericErrors.InvalidParam);
    expect(challenge.title).toBe('Outro desafio');
  });
});
