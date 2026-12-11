import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateChallengeErrors from './updateChallenge.error';
import { UpdateChallengeService } from './updateChallenge.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('UpdateChallengeService', () => {
  let service: UpdateChallengeService;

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
    title: 'Tire uma foto do buquê',
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateChallengeService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
      ],
    }).compile();

    service = module.get(UpdateChallengeService);

    jest.resetAllMocks();
  });

  it('should rename a challenge of the owner event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(challenge);
    challengeRepoMock.update.mockResolvedValueOnce(challenge.id.toValue());

    const result = await service.execute(payload());

    expect(result).toBe(challenge.id.toValue());
    expect(challengeRepoMock.findByIdAndEvent).toHaveBeenCalledWith(challenge.id.toValue(), event.id);
    expect(challengeRepoMock.update.mock.calls[0][0].title).toBe('Tire uma foto do buquê');
  });

  it('should answer not found for a challenge of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(null);

    await expect(service.execute(payload())).rejects.toThrow(UpdateChallengeErrors.ChallengeNotFound);
    expect(challengeRepoMock.update).not.toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute(payload({ userId: faker.string.uuid() }))).rejects.toThrow(
      UpdateChallengeErrors.EventNotFound,
    );
    expect(challengeRepoMock.findByIdAndEvent).not.toHaveBeenCalled();
  });
});
