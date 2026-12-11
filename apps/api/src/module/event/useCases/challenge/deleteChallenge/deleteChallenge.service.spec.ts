import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DeleteChallengeErrors from './deleteChallenge.error';
import { DeleteChallengeService } from './deleteChallenge.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('DeleteChallengeService', () => {
  let service: DeleteChallengeService;

  const eventRepoMock = new FakeEventRepository();
  const challengeRepoMock = new FakeChallengeRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });

  const challenge = fakeChallenge({ eventId: event.id.toValue() });

  const payload = (overrides = {}) => ({
    id: challenge.id.toValue(),
    eventId: event.id.toValue(),
    userId: ownerId,
    isAdmin: false,
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteChallengeService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
      ],
    }).compile();

    service = module.get(DeleteChallengeService);

    jest.resetAllMocks();
  });

  it('should remove a challenge of the owner event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(challenge);

    await service.execute(payload());

    expect(challengeRepoMock.delete).toHaveBeenCalledWith(challenge.id);
  });

  it('should let an admin remove a challenge of any event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(challenge);

    await service.execute(payload({ userId: faker.string.uuid(), isAdmin: true }));

    expect(challengeRepoMock.delete).toHaveBeenCalled();
  });

  it('should answer not found for a challenge of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(null);

    await expect(service.execute(payload())).rejects.toThrow(DeleteChallengeErrors.ChallengeNotFound);
    expect(challengeRepoMock.delete).not.toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute(payload({ userId: faker.string.uuid() }))).rejects.toThrow(
      DeleteChallengeErrors.EventNotFound,
    );
    expect(challengeRepoMock.delete).not.toHaveBeenCalled();
  });
});
