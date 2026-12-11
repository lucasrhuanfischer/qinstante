import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { FindCurrentChallengeService } from './findCurrentChallenge.service';

import Challenge from '@/module/event/domain/challenge/challenge';
import GuestChallengeQueueItem from '@/module/event/domain/challenge/guestChallengeQueueItem';
import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IGuestChallengeQueueRepositorySymbol } from '@/module/event/repositories/guestChallengeQueue.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeGuestChallengeQueueItem } from '@/module/event/repositories/tests/entities/fakeGuestChallengeQueueItem';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeGuestChallengeQueueRepository } from '@/module/event/repositories/tests/repositories/fakeGuestChallengeQueue.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { ChallengeModeEnum } from '@/shared/types/event/event';

describe('FindCurrentChallengeService', () => {
  let service: FindCurrentChallengeService;

  const challengeRepoMock = new FakeChallengeRepository();
  const queueRepoMock = new FakeGuestChallengeQueueRepository();
  const memoryRepoMock = new FakeMemoryRepository();

  const startAt = new Date('2026-12-12T03:00:00.000Z');
  const endAt = new Date('2026-12-13T02:59:59.999Z');
  const during = new Date('2026-12-12T22:00:00.000Z');
  const guestId = faker.string.uuid();

  const enabledEvent = fakeEvent({ startAt, endAt, challengesEnabled: true });

  let queue: GuestChallengeQueueItem[];

  const makeChallenges = (count: number): Challenge[] =>
    Array.from({ length: count }, () => fakeChallenge({ eventId: enabledEvent.id.toValue() }));

  const queueOf = (challenges: Challenge[]) =>
    challenges.map((challenge, position) =>
      fakeGuestChallengeQueueItem({ guestId, challengeId: challenge.id.toValue(), position }),
    );

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindCurrentChallengeService,
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
        { provide: IGuestChallengeQueueRepositorySymbol, useValue: queueRepoMock },
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
      ],
    }).compile();

    service = module.get(FindCurrentChallengeService);

    jest.resetAllMocks();

    queue = [];
    queueRepoMock.listByGuest.mockImplementation(async () =>
      [...queue].sort((a, b) => a.position - b.position),
    );
    queueRepoMock.appendMany.mockImplementation(async (items: GuestChallengeQueueItem[]) => {
      queue.push(...items);
    });
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValue([]);
  });

  it('should hide every game data when challenges are off', async () => {
    const event = fakeEvent({ startAt, endAt, challengesEnabled: false });

    const result = await service.execute({ event, guestId, now: during });

    expect(result).toEqual({
      enabled: false,
      mode: ChallengeModeEnum.LIST,
      list: [],
      state: 'active',
      startAt,
      identified: true,
      challenge: null,
      completed: 0,
      total: 0,
    });
    expect(challengeRepoMock.listByEvent).not.toHaveBeenCalled();
  });

  it('should give an anonymous guest the total but no challenge', async () => {
    challengeRepoMock.listByEvent.mockResolvedValueOnce(makeChallenges(10));

    const result = await service.execute({ event: enabledEvent, guestId: null, now: during });

    expect(result).toMatchObject({ identified: false, challenge: null, completed: 0, total: 10 });
    expect(queueRepoMock.appendMany).not.toHaveBeenCalled();
  });

  it.each([
    ['before the start', new Date('2026-12-11T12:00:00.000Z'), 'not_started'],
    ['after the end', new Date('2026-12-14T12:00:00.000Z'), 'finished'],
  ])('should not hand out a challenge %s', async (_, now, state) => {
    const challenges = makeChallenges(3);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValueOnce([challenges[0].id.toValue()]);

    const result = await service.execute({ event: enabledEvent, guestId, now });

    expect(result).toMatchObject({ state, challenge: null, completed: 1, total: 3 });
    expect(queueRepoMock.appendMany).not.toHaveBeenCalled();
  });

  it('should shuffle the whole list into the queue on the first visit', async () => {
    const challenges = makeChallenges(10);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    const appended: GuestChallengeQueueItem[] = queueRepoMock.appendMany.mock.calls[0][0];
    expect(appended).toHaveLength(10);
    expect(appended.map((item) => item.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set(appended.map((item) => item.challengeId.toValue()))).toEqual(
      new Set(challenges.map((challenge) => challenge.id.toValue())),
    );
    expect(result.challenge.id).toBe(appended[0].challengeId.toValue());
    expect(result).toMatchObject({ identified: true, completed: 0, total: 10 });
  });

  it('should put a challenge created later after the highest position', async () => {
    const challenges = makeChallenges(3);
    queue = queueOf(challenges.slice(0, 2)).map((item, index) =>
      fakeGuestChallengeQueueItem({
        guestId,
        challengeId: item.challengeId.toValue(),
        position: index === 0 ? 4 : 7,
      }),
    );
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);

    await service.execute({ event: enabledEvent, guestId, now: during });

    const appended: GuestChallengeQueueItem[] = queueRepoMock.appendMany.mock.calls[0][0];
    expect(appended).toHaveLength(1);
    expect(appended[0].challengeId.equals(challenges[2].id)).toBe(true);
    expect(appended[0].position).toBe(8);
  });

  it('should skip completed challenges and count only active ones', async () => {
    const challenges = makeChallenges(3);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValueOnce([
      challenges[0].id.toValue(),
      faker.string.uuid(),
    ]);

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result.challenge).toEqual({ id: challenges[1].id.toValue(), title: challenges[1].title });
    expect(result).toMatchObject({ completed: 1, total: 3 });
    expect(queueRepoMock.appendMany).not.toHaveBeenCalled();
  });

  it('should ignore a removed challenge still in the queue', async () => {
    const challenges = makeChallenges(3);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges.slice(1));

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result.challenge.id).toBe(challenges[1].id.toValue());
    expect(result.total).toBe(2);
  });

  it('should return no challenge when every one is completed', async () => {
    const challenges = makeChallenges(2);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValueOnce(
      challenges.map((challenge) => challenge.id.toValue()),
    );

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result).toMatchObject({ challenge: null, completed: 2, total: 2 });
  });

  it('should return no challenge when the event has none', async () => {
    challengeRepoMock.listByEvent.mockResolvedValueOnce([]);

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result).toMatchObject({ challenge: null, completed: 0, total: 0 });
    expect(queueRepoMock.appendMany).not.toHaveBeenCalled();
  });
  it('should list completed ones from the most recent, then the next five pending in queue order', async () => {
    const challenges = makeChallenges(8);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValueOnce([
      challenges[2].id.toValue(),
      challenges[0].id.toValue(),
    ]);

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result.mode).toBe(ChallengeModeEnum.LIST);
    expect(result.list).toEqual(
      [2, 0, 1, 3, 4, 5, 6].map((index) => ({
        id: challenges[index].id.toValue(),
        title: challenges[index].title,
        completed: index === 0 || index === 2,
      })),
    );
  });

  it('should skip completed challenges that were removed from the event', async () => {
    const challenges = makeChallenges(3);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);
    memoryRepoMock.findCompletedChallengeIds.mockResolvedValueOnce([
      new UniqueEntityID(faker.string.uuid()).toValue(),
      challenges[1].id.toValue(),
    ]);

    const result = await service.execute({ event: enabledEvent, guestId, now: during });

    expect(result.list.map((item) => [item.id, item.completed])).toEqual([
      [challenges[1].id.toValue(), true],
      [challenges[0].id.toValue(), false],
      [challenges[2].id.toValue(), false],
    ]);
  });

  it('should not build the list in draw mode', async () => {
    const event = fakeEvent({ startAt, endAt, challengesEnabled: true, challengeMode: ChallengeModeEnum.DRAW });
    const challenges = makeChallenges(3);
    queue = queueOf(challenges);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);

    const result = await service.execute({ event, guestId, now: during });

    expect(result).toMatchObject({ mode: ChallengeModeEnum.DRAW, list: [] });
    expect(result.challenge.id).toBe(challenges[0].id.toValue());
  });
});
