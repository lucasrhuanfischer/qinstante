import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { IdentifyEventGuestDTO } from './dto/identifyEventGuest.dto';
import IdentifyEventGuestErrors from './identifyEventGuest.error';
import { IdentifyEventGuestService } from './identifyEventGuest.service';

import { MAX_REENTRY_ATTEMPTS } from '@/module/event/domain/eventGuest/eventGuest.consts';
import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';
import { FakeJwtService } from '@/shared/test/services/fakeJwtService';
import { EventAccessTypeEnum } from '@/shared/types/event/event';

const makePayload = (overrides?: Partial<IdentifyEventGuestDTO>): IdentifyEventGuestDTO => {
  const event = fakeEvent({ availableUntil: faker.date.future() });

  return {
    name: 'Ana Souza',
    phone: '(11) 98888-7777',
    acceptedTerms: true,
    eventId: event.id.toValue(),
    event,
    session: { accessId: faker.string.uuid(), accessType: EventAccessTypeEnum.GUEST, guestId: null },
    ...overrides,
  };
};

const token = { accessToken: 'token', expiresIn: 1000, expiresAt: 1000 };

describe('IdentifyEventGuestService', () => {
  let service: IdentifyEventGuestService;

  const eventGuestRepoMock = new FakeEventGuestRepository();
  const jwtServiceMock = new FakeJwtService();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdentifyEventGuestService,
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
        { provide: IJwtServiceSymbol, useValue: jwtServiceMock },
      ],
    }).compile();

    service = module.get<IdentifyEventGuestService>(IdentifyEventGuestService);

    jest.resetAllMocks();
    jwtServiceMock.generateEventToken.mockResolvedValue(token);
  });

  it('should register a new guest with the normalized phone and issue a token with the guest id', async () => {
    const payload = makePayload();

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null);
    eventGuestRepoMock.createIfAbsent.mockImplementationOnce(async (guest) => guest);

    const result = await service.execute(payload);

    expect(eventGuestRepoMock.findByEventAndPhone).toHaveBeenCalledWith(payload.eventId, '11988887777');
    const created = eventGuestRepoMock.createIfAbsent.mock.calls[0][0];
    expect(created.phone.value).toBe('11988887777');
    expect(created.name.value).toBe('Ana Souza');
    expect(created.consentedAt).toBeInstanceOf(Date);
    expect(eventGuestRepoMock.reserveReentryAttempt).not.toHaveBeenCalled();

    expect(result.returning).toBe(false);
    expect(result.token).toEqual(token);
    expect(jwtServiceMock.generateEventToken).toHaveBeenCalledWith({
      id: payload.eventId,
      tokenId: payload.session.accessId,
      type: payload.session.accessType,
      slug: payload.event.slug.value,
      expiresAt: payload.event.availableUntil.getTime(),
      guestId: created.id.toValue(),
    });
  });

  it('should return the same guest when the name matches ignoring accents and case', async () => {
    const existing = fakeEventGuest({ name: 'José da Silva', phone: '11988887777' });
    const payload = makePayload({ name: '  JOSE  da silva ', phone: '+55 11 98888-7777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);
    eventGuestRepoMock.reserveReentryAttempt.mockResolvedValueOnce(1);

    const result = await service.execute(payload);

    expect(result.returning).toBe(true);
    expect(result.guest.id.toValue()).toBe(existing.id.toValue());
    expect(eventGuestRepoMock.createIfAbsent).not.toHaveBeenCalled();
    expect(eventGuestRepoMock.resetReentryAttempts).toHaveBeenCalledWith(existing.id);
    expect(jwtServiceMock.generateEventToken).toHaveBeenCalledWith(
      expect.objectContaining({ guestId: existing.id.toValue() }),
    );
  });

  it('should reject a known phone with a different name without resetting the counter', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);
    eventGuestRepoMock.reserveReentryAttempt.mockResolvedValueOnce(2);

    const promise = service.execute(makePayload({ name: 'Maria Lima' }));

    await expect(promise).rejects.toThrow(IdentifyEventGuestErrors.NameMismatch);
    await expect(promise).rejects.not.toThrow(/Ana/);
    expect(eventGuestRepoMock.resetReentryAttempts).not.toHaveBeenCalled();
    expect(jwtServiceMock.generateEventToken).not.toHaveBeenCalled();
  });

  it('should block after the maximum number of attempts, even with the right name', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);
    eventGuestRepoMock.reserveReentryAttempt.mockResolvedValueOnce(MAX_REENTRY_ATTEMPTS + 1);

    await expect(service.execute(makePayload())).rejects.toThrow(IdentifyEventGuestErrors.TooManyAttempts);
    expect(eventGuestRepoMock.resetReentryAttempts).not.toHaveBeenCalled();
  });

  it('should reserve the attempt with a 15 minute window', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);
    eventGuestRepoMock.reserveReentryAttempt.mockResolvedValueOnce(1);

    await service.execute(makePayload());

    const [id, now, windowStart] = eventGuestRepoMock.reserveReentryAttempt.mock.calls[0];
    expect(id).toBe(existing.id);
    expect(now.getTime() - windowStart.getTime()).toBe(15 * 60 * 1000);
  });

  it('should fall back to reentry when a concurrent request created the same phone', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
    eventGuestRepoMock.createIfAbsent.mockResolvedValueOnce(null);
    eventGuestRepoMock.reserveReentryAttempt.mockResolvedValueOnce(1);

    const result = await service.execute(makePayload());

    expect(result.returning).toBe(true);
    expect(result.guest.id.toValue()).toBe(existing.id.toValue());
    expect(eventGuestRepoMock.reserveReentryAttempt).toHaveBeenCalled();
  });

  it.each([false, undefined])('should require consent (acceptedTerms = %p)', async (acceptedTerms) => {
    await expect(service.execute(makePayload({ acceptedTerms }))).rejects.toThrow(
      IdentifyEventGuestErrors.ConsentRequired,
    );
    expect(eventGuestRepoMock.findByEventAndPhone).not.toHaveBeenCalled();
  });

  it('should reject an invalid phone', async () => {
    await expect(service.execute(makePayload({ phone: '98888-777' }))).rejects.toThrow(
      GenericErrors.InvalidParam,
    );
    expect(eventGuestRepoMock.findByEventAndPhone).not.toHaveBeenCalled();
  });

  it('should reject a name shorter than 2 characters', async () => {
    await expect(service.execute(makePayload({ name: ' a ' }))).rejects.toThrow(GenericErrors.InvalidParam);
  });
});
