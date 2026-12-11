import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import GetOrganizerChallengeRankingErrors from './getOrganizerChallengeRanking.error';
import { GetOrganizerChallengeRankingService } from './getOrganizerChallengeRanking.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';

describe('GetOrganizerChallengeRankingService', () => {
  let service: GetOrganizerChallengeRankingService;

  const eventRepoMock = new FakeEventRepository();
  const eventGuestRepoMock = new FakeEventGuestRepository();
  const memoryRepoMock = new FakeMemoryRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId, challengesEnabled: true, challengePrize: 'Espumante' });
  const eventId = event.id.toValue();

  const ana = fakeEventGuest({ eventId, name: 'Ana Souza' });
  const bruno = fakeEventGuest({ eventId, name: 'Bruno Lima' });
  const carla = fakeEventGuest({ eventId, name: 'Carla Melo', phone: null, anonymizedAt: new Date() });
  const diego = fakeEventGuest({ eventId, name: 'Diego Reis' });
  const eva = fakeEventGuest({ eventId, name: 'Eva Rocha' });
  const fabio = fakeEventGuest({ eventId, name: 'Fábio Dias', disqualifiedAt: new Date() });

  const at = (minute: number) => new Date(Date.UTC(2026, 11, 12, 22, minute));
  const completion = (guestId: string, challengeId: string, minute: number) => ({
    guestId,
    challengeId,
    doneAt: at(minute),
  });

  const completions = [
    completion(ana.id.toValue(), 'c1', 1),
    completion(ana.id.toValue(), 'c2', 2),
    completion(ana.id.toValue(), 'c3', 3),
    completion(bruno.id.toValue(), 'c1', 4),
    completion(bruno.id.toValue(), 'c2', 5),
    completion(carla.id.toValue(), 'c1', 6),
    completion(diego.id.toValue(), 'c1', 7),
    ...['c1', 'c2', 'c3', 'c4'].map((id, index) => completion(fabio.id.toValue(), id, index)),
  ];

  const payload = (overrides = {}) => ({ eventId, userId: ownerId, isAdmin: false, ...overrides });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetOrganizerChallengeRankingService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
      ],
    }).compile();

    service = module.get(GetOrganizerChallengeRankingService);

    jest.resetAllMocks();

    eventRepoMock.findById.mockResolvedValue(event);
    eventGuestRepoMock.listByEvent.mockResolvedValue([fabio, eva, diego, carla, bruno, ana]);
    memoryRepoMock.listChallengeCompletions.mockResolvedValue(completions);
  });

  it('should list classified guests, then guests without points, then disqualified ones', async () => {
    const result = await service.execute(payload());

    expect(memoryRepoMock.listChallengeCompletions).toHaveBeenCalledWith(event.id, {
      includeDisqualified: true,
    });
    expect(result.enabled).toBe(true);
    expect(result.prize).toBe('Espumante');
    expect(result.participants.map((entry) => [entry.name, entry.points, entry.position])).toEqual([
      ['Ana Souza', 3, 1],
      ['Bruno Lima', 2, 2],
      ['Carla Melo', 1, 3],
      ['Diego Reis', 1, 4],
      ['Eva Rocha', 0, null],
      ['Fábio Dias', 4, null],
    ]);
    expect(result.participants[5].disqualified).toBe(true);
  });

  it('should show the phone only for the podium and keep it null when anonymized', async () => {
    const result = await service.execute(payload());

    const phones = Object.fromEntries(result.participants.map((entry) => [entry.name, entry.phone]));
    expect(phones['Ana Souza']).toBe(ana.phone.value);
    expect(phones['Bruno Lima']).toBe(bruno.phone.value);
    expect(phones['Carla Melo']).toBeNull();
    expect(phones['Diego Reis']).toBeNull();
    expect(phones['Eva Rocha']).toBeNull();
    expect(phones['Fábio Dias']).toBeNull();
  });

  it('should let an admin see the ranking of any event', async () => {
    const result = await service.execute(payload({ userId: faker.string.uuid(), isAdmin: true }));

    expect(result.participants).toHaveLength(6);
  });

  it('should answer not found to an organizer of another event', async () => {
    await expect(service.execute(payload({ userId: faker.string.uuid() }))).rejects.toThrow(
      GetOrganizerChallengeRankingErrors.EventNotFound,
    );
    expect(memoryRepoMock.listChallengeCompletions).not.toHaveBeenCalled();
  });

  it('should answer not found when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute(payload())).rejects.toThrow(GetOrganizerChallengeRankingErrors.EventNotFound);
  });
});
