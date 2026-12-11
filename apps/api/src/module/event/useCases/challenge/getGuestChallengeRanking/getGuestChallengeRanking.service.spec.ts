import { Test, TestingModule } from '@nestjs/testing';

import { GetGuestChallengeRankingService } from './getGuestChallengeRanking.service';

import { ChallengeCompletion } from '@/module/event/domain/challenge/services/rankChallengeGuests';
import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';

describe('GetGuestChallengeRankingService', () => {
  let service: GetGuestChallengeRankingService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventGuestRepoMock = new FakeEventGuestRepository();

  const startAt = new Date('2026-12-12T03:00:00.000Z');
  const endAt = new Date('2026-12-13T02:59:59.999Z');
  const during = new Date('2026-12-12T22:00:00.000Z');
  const event = fakeEvent({ startAt, endAt, challengesEnabled: true, challengePrize: 'Espumante' });

  const guests: EventGuest[] = Array.from({ length: 12 }, (_, index) =>
    fakeEventGuest({ eventId: event.id.toValue(), name: `Convidado${index} Sobrenome${index}` }),
  );

  // Guest i completes 12 - i challenges, so guest 0 leads and guest 11 has a single point.
  const completions: ChallengeCompletion[] = guests.flatMap((guest, index) =>
    Array.from({ length: 12 - index }, (_, challenge) => ({
      guestId: guest.id.toValue(),
      challengeId: `challenge-${challenge}`,
      doneAt: new Date(during.getTime() - 60_000 + challenge),
    })),
  );

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetGuestChallengeRankingService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
      ],
    }).compile();

    service = module.get(GetGuestChallengeRankingService);

    jest.resetAllMocks();

    memoryRepoMock.listChallengeCompletions.mockResolvedValue(completions);
    eventGuestRepoMock.findByIds.mockImplementation(async (ids: string[]) =>
      guests.filter((guest) => ids.includes(guest.id.toValue())),
    );
    eventGuestRepoMock.findById.mockImplementation(
      async (id: string) => guests.find((guest) => guest.id.toValue() === id) ?? null,
    );
  });

  it('should return the top 10 with public names, points and the prize', async () => {
    const result = await service.execute({ event, guestId: null, now: during });

    expect(memoryRepoMock.listChallengeCompletions).toHaveBeenCalledWith(event.id);
    expect(result.enabled).toBe(true);
    expect(result.state).toBe('active');
    expect(result.prize).toBe('Espumante');
    expect(result.top).toHaveLength(10);
    expect(result.top[0]).toEqual({ position: 1, name: 'Convidado0 S.', points: 12 });
    expect(result.top[9]).toEqual({ position: 10, name: 'Convidado9 S.', points: 3 });
    expect(JSON.stringify(result)).not.toContain(guests[0].id.toValue());
    expect(JSON.stringify(result)).not.toContain(guests[0].phone.value);
  });

  it('should return no self entry for an anonymous guest', async () => {
    const result = await service.execute({ event, guestId: null, now: during });

    expect(result.me).toBeNull();
  });

  it('should give the guest position inside the top', async () => {
    const result = await service.execute({ event, guestId: guests[2].id.toValue(), now: during });

    expect(result.me).toEqual({ position: 3, points: 10, name: 'Convidado2 S.', pointsToPodium: null });
  });

  it('should give the guest position outside the top', async () => {
    const result = await service.execute({ event, guestId: guests[11].id.toValue(), now: during });

    expect(result.me).toEqual({ position: 12, points: 1, name: 'Convidado11 S.', pointsToPodium: 10 });
  });

  it('should report zero points for a guest who did not score yet', async () => {
    const newcomer = fakeEventGuest({ eventId: event.id.toValue() });
    eventGuestRepoMock.findById.mockResolvedValueOnce(newcomer);

    const result = await service.execute({ event, guestId: newcomer.id.toValue(), now: during });

    expect(result.me).toEqual({
      position: null,
      points: 0,
      name: newcomer.name.publicName,
      pointsToPodium: 11,
    });
  });

  it('should return no self entry for a disqualified guest', async () => {
    const disqualified = fakeEventGuest({ eventId: event.id.toValue(), disqualifiedAt: new Date() });
    eventGuestRepoMock.findById.mockResolvedValueOnce(disqualified);

    const result = await service.execute({ event, guestId: disqualified.id.toValue(), now: during });

    expect(result.me).toBeNull();
  });

  it('should return an empty ranking when challenges are off', async () => {
    const disabled = fakeEvent({ startAt, endAt, challengesEnabled: false, challengePrize: 'Espumante' });

    const result = await service.execute({ event: disabled, guestId: guests[0].id.toValue(), now: during });

    expect(result).toEqual({ enabled: false, state: 'active', prize: null, top: [], me: null });
    expect(memoryRepoMock.listChallengeCompletions).not.toHaveBeenCalled();
  });

  it('should label the ranking as finished after the event', async () => {
    const result = await service.execute({ event, guestId: null, now: new Date('2026-12-14T12:00:00Z') });

    expect(result.state).toBe('finished');
  });
});
