import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DeleteEventErrors from './deleteEvent.error';
import { DeleteEventService } from './deleteEvent.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { EventStatusEnum } from '@/shared/types/event/event';

describe('DeleteEventService', () => {
  let service: DeleteEventService;

  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteEventService,
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
      ],
    }).compile();

    service = module.get<DeleteEventService>(DeleteEventService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete an event successfully', async () => {
    const event = fakeEvent();

    eventRepoMock.findById.mockResolvedValueOnce(event);
    eventRepoMock.delete.mockResolvedValueOnce(true);

    const result = await service.execute({ id: event.id.toValue(), userId: event.userId.toValue() });

    expect(result).toBeUndefined();
    expect(eventRepoMock.delete).toHaveBeenCalled();
    expect(eventRepoMock.findById).toHaveBeenCalledWith(event.id.toValue());
  });

  it('should throw a event in progress error if event is in progress', async () => {
    const event = fakeEvent({ status: EventStatusEnum.IN_PROGRESS });

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute({ id: event.id.toValue(), userId: event.userId.toValue() })).rejects.toThrow(
      GenericErrors.InvalidParam,
    );

    expect(eventRepoMock.delete).not.toHaveBeenCalled();
    expect(eventRepoMock.findById).toHaveBeenCalledWith(event.id.toValue());
  });

  it('should throw a not found error if event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid(), isAdmin: true })).rejects.toThrow(
      GenericErrors.NotFound,
    );

    expect(eventRepoMock.delete).not.toHaveBeenCalled();
    expect(eventRepoMock.findById).toHaveBeenCalled();
  });

  it('should throw a not found error if the event belongs to another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(DeleteEventErrors.NotFoundError);

    expect(eventRepoMock.delete).not.toHaveBeenCalled();
  });

  it('should check ownership before the in progress status', async () => {
    const event = fakeEvent({ status: EventStatusEnum.IN_PROGRESS });

    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(DeleteEventErrors.NotFoundError);
  });

  it('should let an admin delete an event of another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findById.mockResolvedValueOnce(event);
    eventRepoMock.delete.mockResolvedValueOnce(true);

    await service.execute({ id: event.id.toValue(), userId: faker.string.uuid(), isAdmin: true });

    expect(eventRepoMock.delete).toHaveBeenCalledWith(event.id.toValue());
  });
});
