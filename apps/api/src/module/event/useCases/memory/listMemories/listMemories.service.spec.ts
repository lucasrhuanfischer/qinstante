import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import ListMemoriesErrors from './listMemories.error';
import { ListMemoriesService } from './listMemories.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { IMemoryLikeRepositorySymbol } from '@/module/event/repositories/memoryLike.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { FakeMemoryLikeRepository } from '@/module/event/repositories/tests/repositories/fakeMemoryLike.repository';

describe('ListMemoriesService', () => {
  let service: ListMemoriesService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();
  const memoryLikeRepoMock = new FakeMemoryLikeRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });
  const eventId = event.id.toValue();
  const emptyPage = { data: [], meta: { total: 0, page: 1, limit: 20, pages: 0, hasNextPage: false } };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListMemoriesService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IMemoryLikeRepositorySymbol, useValue: memoryLikeRepoMock },
      ],
    }).compile();

    service = module.get<ListMemoriesService>(ListMemoriesService);

    jest.resetAllMocks();

    memoryRepoMock.listWithFiles.mockResolvedValue(emptyPage);
  });

  it('should list hidden memories to the owner when asked', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    const result = await service.execute({ eventId, hidden: true, userId: ownerId, isAdmin: false });

    expect(result).toEqual({ ...emptyPage, likedMemoryIds: [] });
    expect(eventRepoMock.findById).toHaveBeenCalledWith(eventId);
    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { hidden: true });
  });

  it('should throw EventNotFound when the event belongs to another user', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute({ eventId, userId: faker.string.uuid(), isAdmin: false })).rejects.toThrow(
      ListMemoriesErrors.EventNotFound,
    );

    expect(memoryRepoMock.listWithFiles).not.toHaveBeenCalled();
  });

  it('should throw EventNotFound when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ eventId, userId: ownerId, isAdmin: false })).rejects.toThrow(
      ListMemoriesErrors.EventNotFound,
    );
  });

  it('should let an admin list memories of any event', async () => {
    await service.execute({ eventId, hidden: true, userId: faker.string.uuid(), isAdmin: true });

    expect(eventRepoMock.findById).not.toHaveBeenCalled();
    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { hidden: true });
  });

  it('should list only visible memories to the guest even when hidden ones are requested', async () => {
    await service.execute({ eventId, hidden: true, guestEventId: eventId });

    expect(eventRepoMock.findById).not.toHaveBeenCalled();
    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { hidden: false });
  });

  it('should throw EventNotFound when the guest asks for another event', async () => {
    await expect(service.execute({ eventId, guestEventId: faker.string.uuid() })).rejects.toThrow(
      ListMemoriesErrors.EventNotFound,
    );

    expect(memoryRepoMock.listWithFiles).not.toHaveBeenCalled();
  });

  it('should keep only challenge photos for the guest who asks for them', async () => {
    await service.execute({
      eventId,
      fromChallenge: true,
      guestEventId: eventId,
      guestId: faker.string.uuid(),
    });

    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { fromChallenge: true, hidden: false });
  });

  it('should narrow the list to the identified guest who asks for their own photos', async () => {
    const guestId = faker.string.uuid();

    await service.execute({ eventId, mine: true, guestEventId: eventId, guestId });

    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { hidden: false, guestId });
  });

  it('should ignore the guest id when the guest does not ask for their own photos', async () => {
    await service.execute({ eventId, guestEventId: eventId, guestId: faker.string.uuid() });

    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { hidden: false });
  });

  it('should throw GuestNotIdentified when an anonymous guest asks for their own photos', async () => {
    await expect(service.execute({ eventId, mine: true, guestEventId: eventId })).rejects.toThrow(
      ListMemoriesErrors.GuestNotIdentified,
    );

    expect(memoryRepoMock.listWithFiles).not.toHaveBeenCalled();
  });

  it('should drop the own photos filter for the organizer and keep the challenge filter', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await service.execute({ eventId, mine: true, fromChallenge: true, userId: ownerId, isAdmin: false });

    expect(memoryRepoMock.listWithFiles).toHaveBeenCalledWith(eventId, { fromChallenge: true });
  });

  describe('liked photos of the viewer', () => {
    const guestId = faker.string.uuid();
    const memories = [fakeMemory({ eventId }), fakeMemory({ eventId })];
    const page = { ...emptyPage, data: memories, meta: { ...emptyPage.meta, total: 2, pages: 1 } };

    it('should return the photos of the page liked by the identified guest', async () => {
      const likedId = memories[1].id.toValue();
      memoryRepoMock.listWithFiles.mockResolvedValueOnce(page);
      memoryLikeRepoMock.findLikedMemoryIds.mockResolvedValueOnce([likedId]);

      const result = await service.execute({ eventId, guestEventId: eventId, guestId });

      expect(memoryLikeRepoMock.findLikedMemoryIds).toHaveBeenCalledWith(
        guestId,
        memories.map((memory) => memory.id),
      );
      expect(result).toEqual({ ...page, likedMemoryIds: [likedId] });
    });

    it('should not look up likes for an anonymous guest', async () => {
      memoryRepoMock.listWithFiles.mockResolvedValueOnce(page);

      const result = await service.execute({ eventId, guestEventId: eventId });

      expect(memoryLikeRepoMock.findLikedMemoryIds).not.toHaveBeenCalled();
      expect(result.likedMemoryIds).toEqual([]);
    });

    it('should not look up likes when the page is empty', async () => {
      const result = await service.execute({ eventId, guestEventId: eventId, guestId });

      expect(memoryLikeRepoMock.findLikedMemoryIds).not.toHaveBeenCalled();
      expect(result.likedMemoryIds).toEqual([]);
    });

    it('should not look up likes for the organizer', async () => {
      eventRepoMock.findById.mockResolvedValueOnce(event);
      memoryRepoMock.listWithFiles.mockResolvedValueOnce(page);

      const result = await service.execute({ eventId, userId: ownerId, isAdmin: false });

      expect(memoryLikeRepoMock.findLikedMemoryIds).not.toHaveBeenCalled();
      expect(result.likedMemoryIds).toEqual([]);
    });
  });
});
