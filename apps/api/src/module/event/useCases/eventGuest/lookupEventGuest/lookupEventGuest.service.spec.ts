import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { LookupEventGuestService } from './lookupEventGuest.service';

import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { fakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('LookupEventGuestService', () => {
  let service: LookupEventGuestService;

  const eventGuestRepoMock = new FakeEventGuestRepository();
  const eventId = faker.string.uuid();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LookupEventGuestService,
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
      ],
    }).compile();

    service = module.get<LookupEventGuestService>(LookupEventGuestService);

    jest.resetAllMocks();
  });

  it('should return the public name of a guest already in the event', async () => {
    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(
      fakeEventGuest({ name: 'Ana Maria Souza', phone: '11988887777' }),
    );

    const result = await service.execute({ eventId, phone: '+55 (11) 98888-7777' });

    expect(eventGuestRepoMock.findByEventAndPhone).toHaveBeenCalledWith(eventId, '11988887777');
    expect(result).toEqual({ exists: true, name: 'Ana S.' });
  });

  it('should report an unknown phone without a name', async () => {
    eventGuestRepoMock.findByEventAndPhone.mockResolvedValueOnce(null);

    await expect(service.execute({ eventId, phone: '11988887777' })).resolves.toEqual({
      exists: false,
      name: null,
    });
  });

  it('should reject an invalid phone without querying the repository', async () => {
    await expect(service.execute({ eventId, phone: '98888-777' })).rejects.toThrow(GenericErrors.InvalidParam);
    expect(eventGuestRepoMock.findByEventAndPhone).not.toHaveBeenCalled();
  });
});
