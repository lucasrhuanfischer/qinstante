import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { IdentifyEventGuestDTO } from './dto/identifyEventGuest.dto';
import IdentifyEventGuestErrors from './identifyEventGuest.error';
import { IdentifyEventGuestService } from './identifyEventGuest.service';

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

  it('should sign a known phone back in with only the phone, ignoring name and consent', async () => {
    const existing = fakeEventGuest({ name: 'José da Silva', phone: '11988887777' });
    const payload = makePayload({ name: undefined, acceptedTerms: undefined, phone: '+55 11 98888-7777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);

    const result = await service.execute(payload);

    expect(eventGuestRepoMock.findByEventAndPhone).toHaveBeenCalledWith(payload.eventId, '11988887777');
    expect(result.returning).toBe(true);
    expect(result.guest.id.toValue()).toBe(existing.id.toValue());
    expect(eventGuestRepoMock.createIfAbsent).not.toHaveBeenCalled();
    expect(jwtServiceMock.generateEventToken).toHaveBeenCalledWith(
      expect.objectContaining({ guestId: existing.id.toValue() }),
    );
  });

  it('should sign a known phone back in even when a different name is sent', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(existing);

    const result = await service.execute(makePayload({ name: 'Maria Lima' }));

    expect(result.returning).toBe(true);
    expect(result.guest.name.value).toBe('Ana Souza');
  });

  it('should fall back to the existing guest when a concurrent request created the same phone', async () => {
    const existing = fakeEventGuest({ name: 'Ana Souza', phone: '11988887777' });

    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
    eventGuestRepoMock.createIfAbsent.mockResolvedValueOnce(null);

    const result = await service.execute(makePayload());

    expect(result.returning).toBe(true);
    expect(result.guest.id.toValue()).toBe(existing.id.toValue());
  });

  it.each([false, undefined])(
    'should require consent from a new phone (acceptedTerms = %p)',
    async (acceptedTerms) => {
      eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null);

      await expect(service.execute(makePayload({ acceptedTerms }))).rejects.toThrow(
        IdentifyEventGuestErrors.ConsentRequired,
      );
      expect(eventGuestRepoMock.createIfAbsent).not.toHaveBeenCalled();
    },
  );

  it('should reject an invalid phone', async () => {
    await expect(service.execute(makePayload({ phone: '98888-777' }))).rejects.toThrow(
      GenericErrors.InvalidParam,
    );
    expect(eventGuestRepoMock.findByEventAndPhone).not.toHaveBeenCalled();
  });

  it.each([' a ', undefined])('should require a valid name from a new phone (name = %p)', async (name) => {
    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null);

    await expect(service.execute(makePayload({ name }))).rejects.toThrow(GenericErrors.InvalidParam);
    expect(eventGuestRepoMock.createIfAbsent).not.toHaveBeenCalled();
  });
});
