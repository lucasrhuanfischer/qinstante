import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import CreateChallengeErrors from './createChallenge.error';
import { CreateChallengeService } from './createChallenge.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('CreateChallengeService', () => {
  let service: CreateChallengeService;

  const eventRepoMock = new FakeEventRepository();
  const challengeRepoMock = new FakeChallengeRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });

  const payload = (overrides = {}) => ({
    eventId: event.id.toValue(),
    userId: ownerId,
    isAdmin: false,
    title: 'Tire uma foto com a avó',
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateChallengeService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
      ],
    }).compile();

    service = module.get(CreateChallengeService);

    jest.resetAllMocks();
  });

  it('should create a challenge in the owner event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.countByEvent.mockResolvedValueOnce(49);
    challengeRepoMock.create.mockImplementationOnce(async (challenge) => challenge);

    const result = await service.execute(payload({ title: '  Tire uma   foto com a avó ' }));

    expect(result.title).toBe('Tire uma foto com a avó');
    expect(result.eventId.equals(event.id)).toBe(true);
  });

  it('should let an admin create a challenge in any event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.countByEvent.mockResolvedValueOnce(0);
    challengeRepoMock.create.mockImplementationOnce(async (challenge) => challenge);

    await service.execute(payload({ userId: faker.string.uuid(), isAdmin: true }));

    expect(challengeRepoMock.create).toHaveBeenCalled();
  });

  it('should refuse the 51st challenge', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.countByEvent.mockResolvedValueOnce(50);

    await expect(service.execute(payload())).rejects.toThrow(new CreateChallengeErrors.LimitReached().message);
    expect(challengeRepoMock.create).not.toHaveBeenCalled();
  });

  it('should refuse a title outside the length limits', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    challengeRepoMock.countByEvent.mockResolvedValueOnce(0);

    await expect(service.execute(payload({ title: 'ab' }))).rejects.toThrow(GenericErrors.InvalidParam);
    expect(challengeRepoMock.create).not.toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute(payload({ userId: faker.string.uuid() }))).rejects.toThrow(
      CreateChallengeErrors.EventNotFound,
    );
    expect(challengeRepoMock.create).not.toHaveBeenCalled();
  });
});
