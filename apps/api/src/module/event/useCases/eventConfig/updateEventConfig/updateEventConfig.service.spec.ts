import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateEventConfigErrors from './updateEventConfig.error';
import { UpdateEventConfigService } from './updateEventConfig.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IEventConfigRepositorySymbol } from '@/module/event/repositories/eventConfig.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeEventConfig } from '@/module/event/repositories/tests/entities/fakeEventConfig';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeEventConfigRepository } from '@/module/event/repositories/tests/repositories/fakeEventConfig.repository';

describe('UpdateEventConfigService', () => {
  let service: UpdateEventConfigService;

  const eventConfigRepoMock = new FakeEventConfigRepository();
  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateEventConfigService,
        {
          provide: IEventConfigRepositorySymbol,
          useValue: eventConfigRepoMock,
        },
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
      ],
    }).compile();

    service = module.get<UpdateEventConfigService>(UpdateEventConfigService);
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should update a event config successfully', async () => {
    const event = fakeEvent();
    const eventConfig = fakeEventConfig();

    eventRepoMock.findById.mockResolvedValueOnce(event);
    eventConfigRepoMock.findById.mockResolvedValueOnce(eventConfig);
    eventConfigRepoMock.update.mockResolvedValueOnce(eventConfig.id.toValue());

    const result = await service.execute({
      id: eventConfig.id.toValue(),
      eventId: eventConfig.eventId.toValue(),
      userId: event.userId.toValue(),
      isAdmin: false,
      primaryColor: faker.color.rgb(),
      secondaryColor: faker.color.rgb(),
      primaryContrast: faker.color.rgb(),
      secondaryContrast: faker.color.rgb(),
      backgroundColor: faker.color.rgb(),
      backgroundContrast: faker.color.rgb(),
      textColorPrimary: faker.color.rgb(),
      textColorSecondary: faker.color.rgb(),
      welcomeMessage: faker.lorem.sentence(),
    });

    expect(result).toBe(eventConfig.id.toValue());
    expect(eventRepoMock.findById).toHaveBeenCalledWith(eventConfig.eventId.toValue());
    expect(eventConfigRepoMock.update).toHaveBeenCalled();
  });

  it('should throw NotFound when the event belongs to another user', async () => {
    const eventConfig = fakeEventConfig();

    eventRepoMock.findById.mockResolvedValueOnce(fakeEvent());

    await expect(
      service.execute({
        id: eventConfig.id.toValue(),
        eventId: eventConfig.eventId.toValue(),
        userId: faker.string.uuid(),
        isAdmin: false,
        welcomeMessage: faker.lorem.sentence(),
      }),
    ).rejects.toThrow(UpdateEventConfigErrors.NotFound);

    expect(eventConfigRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw NotFound when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ id: faker.string.uuid(), eventId: faker.string.uuid(), userId: faker.string.uuid() }),
    ).rejects.toThrow(UpdateEventConfigErrors.NotFound);

    expect(eventConfigRepoMock.update).not.toHaveBeenCalled();
  });

  it('should let an admin update the config of an event of another user', async () => {
    const eventConfig = fakeEventConfig();

    eventConfigRepoMock.findById.mockResolvedValueOnce(eventConfig);
    eventConfigRepoMock.update.mockResolvedValueOnce(eventConfig.id.toValue());

    const result = await service.execute({
      id: eventConfig.id.toValue(),
      eventId: eventConfig.eventId.toValue(),
      userId: faker.string.uuid(),
      isAdmin: true,
      welcomeMessage: faker.lorem.sentence(),
    });

    expect(result).toBe(eventConfig.id.toValue());
    expect(eventRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should throw NotFound when the config belongs to another event', async () => {
    const eventConfig = fakeEventConfig();

    eventConfigRepoMock.findById.mockResolvedValueOnce(eventConfig);

    await expect(
      service.execute({ id: eventConfig.id.toValue(), eventId: faker.string.uuid(), isAdmin: true }),
    ).rejects.toThrow(UpdateEventConfigErrors.NotFound);

    expect(eventConfigRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw NotFound when the config does not exist', async () => {
    eventConfigRepoMock.findById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ id: faker.string.uuid(), eventId: faker.string.uuid(), isAdmin: true }),
    ).rejects.toThrow(UpdateEventConfigErrors.NotFound);
  });
});
