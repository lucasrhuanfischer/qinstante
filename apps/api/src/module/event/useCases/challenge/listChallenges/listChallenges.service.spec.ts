import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import ListChallengesErrors from './listChallenges.error';
import { ListChallengesService } from './listChallenges.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('ListChallengesService', () => {
  let service: ListChallengesService;

  const eventRepoMock = new FakeEventRepository();
  const challengeRepoMock = new FakeChallengeRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListChallengesService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
      ],
    }).compile();

    service = module.get(ListChallengesService);

    jest.resetAllMocks();
  });

  it('should list the challenges of the owner event', async () => {
    const challenges = [fakeChallenge({ eventId: event.id.toValue() })];

    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.listByEvent.mockResolvedValueOnce(challenges);

    const result = await service.execute({ eventId: event.id.toValue(), userId: ownerId, isAdmin: false });

    expect(result).toBe(challenges);
    expect(challengeRepoMock.listByEvent).toHaveBeenCalledWith(event.id);
  });

  it('should let an admin list the challenges of any event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.listByEvent.mockResolvedValueOnce([]);

    await service.execute({ eventId: event.id.toValue(), userId: faker.string.uuid(), isAdmin: true });

    expect(challengeRepoMock.listByEvent).toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ eventId: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(ListChallengesErrors.EventNotFound);
    expect(challengeRepoMock.listByEvent).not.toHaveBeenCalled();
  });

  it('should answer not found when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ eventId: faker.string.uuid(), userId: ownerId, isAdmin: false }),
    ).rejects.toThrow(ListChallengesErrors.EventNotFound);
  });
});
