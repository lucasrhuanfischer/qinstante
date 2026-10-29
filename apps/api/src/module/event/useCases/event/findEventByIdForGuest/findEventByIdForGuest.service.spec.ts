import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays, subDays } from 'date-fns';

import FindEventByIdForGuestErrors from './findEventByIdForGuest.error';
import { FindEventByIdForGuestService } from './findEventByIdForGuest.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { EventStatusEnum } from '@/shared/types/event/event';

describe('FindEventByIdForGuestService', () => {
  let service: FindEventByIdForGuestService;

  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FindEventByIdForGuestService, { provide: IEventRepositorySymbol, useValue: eventRepoMock }],
    }).compile();

    service = module.get<FindEventByIdForGuestService>(FindEventByIdForGuestService);
    jest.clearAllMocks();
  });

  it('should return the complete event for the guest', async () => {
    const event = fakeEvent({ status: EventStatusEnum.IN_PROGRESS });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute(event.id.toValue());

    expect(result).toBe(event);
    expect(eventRepoMock.findCompleteById).toHaveBeenCalledWith(event.id.toValue());
  });

  it('should throw a not found error when the event does not exist', async () => {
    eventRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(service.execute(faker.string.uuid())).rejects.toThrow(GenericErrors.NotFound);
  });

  it('should return a trial while its guest window is open', async () => {
    const trial = fakeEvent({ isTrial: true, availableUntil: addDays(new Date(), 1) });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(trial);

    await expect(service.execute(trial.id.toValue())).resolves.toBe(trial);
  });

  it('should throw a trial access expired error after the trial guest window', async () => {
    const trial = fakeEvent({ isTrial: true, availableUntil: subDays(new Date(), 1) });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(trial);

    const promise = service.execute(trial.id.toValue());

    await expect(promise).rejects.toThrow(FindEventByIdForGuestErrors.TrialAccessExpired);
    await expect(promise).rejects.toMatchObject({ code: 'TRIAL_ACCESS_EXPIRED' });
  });

  it('should not apply the trial window to a paid event', async () => {
    const paidEvent = fakeEvent({ isTrial: false, availableUntil: subDays(new Date(), 1) });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(paidEvent);

    await expect(service.execute(paidEvent.id.toValue())).resolves.toBe(paidEvent);
  });
});
