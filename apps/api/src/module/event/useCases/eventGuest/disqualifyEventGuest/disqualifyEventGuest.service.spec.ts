import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DisqualifyEventGuestErrors from './disqualifyEventGuest.error';
import { DisqualifyEventGuestService } from './disqualifyEventGuest.service';
import { DisqualifyEventGuestDTO } from './dto/disqualifyEventGuest.dto';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';

describe('DisqualifyEventGuestService', () => {
  let service: DisqualifyEventGuestService;

  const eventGuestRepoMock = new FakeEventGuestRepository();
  const eventRepoMock = new FakeEventRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });

  const makePayload = (overrides?: Partial<DisqualifyEventGuestDTO>): DisqualifyEventGuestDTO => ({
    id: faker.string.uuid(),
    disqualified: true,
    userId: ownerId,
    isAdmin: false,
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DisqualifyEventGuestService,
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
      ],
    }).compile();

    service = module.get<DisqualifyEventGuestService>(DisqualifyEventGuestService);

    jest.resetAllMocks();
  });

  it('should let the owner disqualify a guest', async () => {
    const guest = fakeEventGuest({ eventId: event.id.toValue() });

    eventGuestRepoMock.findById.mockResolvedValueOnce(guest);
    eventRepoMock.findById.mockResolvedValueOnce(event);
    eventGuestRepoMock.update.mockResolvedValueOnce(guest.id.toValue());

    const result = await service.execute(makePayload({ id: guest.id.toValue() }));

    expect(result).toBe(guest.id.toValue());
    expect(eventRepoMock.findById).toHaveBeenCalledWith(guest.eventId);
    const updated = eventGuestRepoMock.update.mock.calls[0][0];
    expect(updated.disqualifiedAt).toBeInstanceOf(Date);
  });

  it('should keep the original date when the guest is already disqualified', async () => {
    const disqualifiedAt = faker.date.past();
    const guest = fakeEventGuest({ eventId: event.id.toValue(), disqualifiedAt });

    eventGuestRepoMock.findById.mockResolvedValueOnce(guest);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute(makePayload({ id: guest.id.toValue() }));

    expect(eventGuestRepoMock.update.mock.calls[0][0].disqualifiedAt).toBe(disqualifiedAt);
  });

  it('should undo a disqualification', async () => {
    const guest = fakeEventGuest({ eventId: event.id.toValue(), disqualifiedAt: new Date() });

    eventGuestRepoMock.findById.mockResolvedValueOnce(guest);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute(makePayload({ id: guest.id.toValue(), disqualified: false }));

    const updated = eventGuestRepoMock.update.mock.calls[0][0];
    expect(updated.disqualifiedAt).toBeNull();
    expect(updated.isDisqualified).toBe(false);
  });

  it('should let an admin disqualify a guest of an event owned by someone else', async () => {
    const guest = fakeEventGuest({ eventId: event.id.toValue() });

    eventGuestRepoMock.findById.mockResolvedValueOnce(guest);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute(makePayload({ id: guest.id.toValue(), userId: faker.string.uuid(), isAdmin: true }));

    expect(eventGuestRepoMock.update).toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    const guest = fakeEventGuest({ eventId: event.id.toValue() });

    eventGuestRepoMock.findById.mockResolvedValueOnce(guest);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute(makePayload({ id: guest.id.toValue(), userId: faker.string.uuid() })),
    ).rejects.toThrow(DisqualifyEventGuestErrors.NotFound);
    expect(eventGuestRepoMock.update).not.toHaveBeenCalled();
  });

  it('should answer not found when the guest does not exist', async () => {
    eventGuestRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute(makePayload())).rejects.toThrow(DisqualifyEventGuestErrors.NotFound);
    expect(eventRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should answer not found when the event no longer exists', async () => {
    eventGuestRepoMock.findById.mockResolvedValueOnce(fakeEventGuest());
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute(makePayload())).rejects.toThrow(DisqualifyEventGuestErrors.NotFound);
  });
});
