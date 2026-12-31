import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { SeedDefaultChallengesService } from './seedDefaultChallenges.service';

import Challenge from '@/module/event/domain/challenge/challenge';
import { DEFAULT_CHALLENGES } from '@/module/event/domain/challenge/challenge.consts';
import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { EventTypeEnum } from '@/shared/types/event/event';

describe('SeedDefaultChallengesService', () => {
  let service: SeedDefaultChallengesService;

  const challengeRepoMock = new FakeChallengeRepository();
  const eventId = UniqueEntityID.create(faker.string.uuid());

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeedDefaultChallengesService,
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
      ],
    }).compile();

    service = module.get(SeedDefaultChallengesService);

    jest.resetAllMocks();
  });

  it.each(Object.values(EventTypeEnum))(
    'should create the ten default challenges of a %s event',
    async (eventType) => {
      challengeRepoMock.countByEventIncludingDeleted.mockResolvedValueOnce(0);

      await service.execute({ eventId, eventType });

      const created: Challenge[] = challengeRepoMock.createBulk.mock.calls[0][0];
      expect(created.map((challenge) => challenge.title)).toEqual(DEFAULT_CHALLENGES[eventType]);
      expect(created).toHaveLength(10);
      expect(created.every((challenge) => challenge.eventId.equals(eventId))).toBe(true);
    },
  );

  it('should give each default challenge a later creation date than the previous one', async () => {
    challengeRepoMock.countByEventIncludingDeleted.mockResolvedValueOnce(0);

    await service.execute({ eventId, eventType: EventTypeEnum.WEDDING });

    const times = challengeRepoMock.createBulk.mock.calls[0][0].map((challenge: Challenge) =>
      challenge.createdAt.getTime(),
    );
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
  });

  it('should not create anything when the event already had challenges, even removed ones', async () => {
    challengeRepoMock.countByEventIncludingDeleted.mockResolvedValueOnce(1);

    await service.execute({ eventId, eventType: EventTypeEnum.WEDDING });

    expect(challengeRepoMock.countByEventIncludingDeleted).toHaveBeenCalledWith(eventId);
    expect(challengeRepoMock.createBulk).not.toHaveBeenCalled();
  });
});
