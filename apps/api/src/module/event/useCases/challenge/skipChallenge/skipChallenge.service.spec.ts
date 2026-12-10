import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import SkipChallengeErrors from './skipChallenge.error';
import { SkipChallengeService } from './skipChallenge.service';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IGuestChallengeQueueRepositorySymbol } from '@/module/event/repositories/guestChallengeQueue.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeGuestChallengeQueueRepository } from '@/module/event/repositories/tests/repositories/fakeGuestChallengeQueue.repository';
import { FindCurrentChallengeService } from '@/module/event/useCases/challenge/findCurrentChallenge/findCurrentChallenge.service';

describe('SkipChallengeService', () => {
  let service: SkipChallengeService;

  const challengeRepoMock = new FakeChallengeRepository();
  const queueRepoMock = new FakeGuestChallengeQueueRepository();
  const findCurrentMock = { execute: jest.fn() };

  const startAt = new Date('2026-12-12T03:00:00.000Z');
  const endAt = new Date('2026-12-13T02:59:59.999Z');
  const during = new Date('2026-12-12T22:00:00.000Z');
  const guestId = faker.string.uuid();
  const event = fakeEvent({ startAt, endAt, challengesEnabled: true });
  const challenge = fakeChallenge({ eventId: event.id.toValue() });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SkipChallengeService,
        { provide: IChallengeRepositorySymbol, useValue: challengeRepoMock },
        { provide: IGuestChallengeQueueRepositorySymbol, useValue: queueRepoMock },
        { provide: FindCurrentChallengeService, useValue: findCurrentMock },
      ],
    }).compile();

    service = module.get(SkipChallengeService);

    jest.resetAllMocks();
  });

  it('should move the challenge to the end and return the next one', async () => {
    const next = { enabled: true, state: 'active', challenge: { id: faker.string.uuid(), title: 'Próximo' } };
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(challenge);
    findCurrentMock.execute.mockResolvedValueOnce(next);

    const result = await service.execute({ id: challenge.id.toValue(), event, guestId, now: during });

    expect(challengeRepoMock.findByIdAndEvent).toHaveBeenCalledWith(challenge.id.toValue(), event.id);
    expect(queueRepoMock.moveToEnd).toHaveBeenCalledWith(guestId, challenge.id);
    expect(findCurrentMock.execute).toHaveBeenCalledWith({ event, guestId, now: during });
    expect(result).toBe(next);
  });

  it('should refuse when challenges are off', async () => {
    const disabled = fakeEvent({ startAt, endAt, challengesEnabled: false });

    await expect(
      service.execute({ id: challenge.id.toValue(), event: disabled, guestId, now: during }),
    ).rejects.toThrow(SkipChallengeErrors.NotActive);
    expect(queueRepoMock.moveToEnd).not.toHaveBeenCalled();
  });

  it('should refuse before the event starts', async () => {
    await expect(
      service.execute({ id: challenge.id.toValue(), event, guestId, now: new Date('2026-12-11T12:00:00Z') }),
    ).rejects.toThrow(SkipChallengeErrors.NotActive);
  });

  it('should refuse an anonymous guest', async () => {
    await expect(
      service.execute({ id: challenge.id.toValue(), event, guestId: null, now: during }),
    ).rejects.toThrow(SkipChallengeErrors.GuestNotIdentified);
  });

  it('should answer not found for a challenge of another event or removed', async () => {
    challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid(), event, guestId, now: during })).rejects.toThrow(
      SkipChallengeErrors.ChallengeNotFound,
    );
    expect(queueRepoMock.moveToEnd).not.toHaveBeenCalled();
  });
});
