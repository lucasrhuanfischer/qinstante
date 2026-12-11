import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateChallengePrizeErrors from './updateChallengePrize.error';
import { UpdateChallengePrizeService } from './updateChallengePrize.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('UpdateChallengePrizeService', () => {
  let service: UpdateChallengePrizeService;

  const eventRepoMock = new FakeEventRepository();
  const ownerId = faker.string.uuid();

  const payload = (eventId: string, overrides = {}) => ({
    eventId,
    userId: ownerId,
    isAdmin: false,
    prize: 'Uma garrafa de espumante',
    ...overrides,
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UpdateChallengePrizeService, { provide: IEventRepositorySymbol, useValue: eventRepoMock }],
    }).compile();

    service = module.get(UpdateChallengePrizeService);

    jest.resetAllMocks();
  });

  it('should save the prize of the owner event', async () => {
    const event = fakeEvent({ userId: ownerId });

    eventRepoMock.findById.mockResolvedValueOnce(event);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute(payload(event.id.toValue()));

    expect(result).toBe(event.id.toValue());
    expect(eventRepoMock.update.mock.calls[0][0].challengePrize).toBe('Uma garrafa de espumante');
  });

  it.each([[''], [null], [undefined]])('should clear the prize when it comes as %p', async (prize) => {
    const event = fakeEvent({ userId: ownerId, challengePrize: 'Antigo' });

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute(payload(event.id.toValue(), { prize }));

    expect(eventRepoMock.update.mock.calls[0][0].challengePrize).toBeNull();
  });

  it('should let an admin change the prize of any event', async () => {
    const event = fakeEvent({ userId: ownerId });

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute(payload(event.id.toValue(), { userId: faker.string.uuid(), isAdmin: true }));

    expect(eventRepoMock.update).toHaveBeenCalled();
  });

  it('should answer not found to an organizer of another event', async () => {
    const event = fakeEvent({ userId: ownerId });

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute(payload(event.id.toValue(), { userId: faker.string.uuid() }))).rejects.toThrow(
      UpdateChallengePrizeErrors.EventNotFound,
    );
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should answer not found when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute(payload(faker.string.uuid()))).rejects.toThrow(
      UpdateChallengePrizeErrors.EventNotFound,
    );
  });
});
