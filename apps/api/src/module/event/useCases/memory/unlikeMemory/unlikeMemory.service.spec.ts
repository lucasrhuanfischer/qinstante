import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UnlikeMemoryErrors from './unlikeMemory.error';
import { UnlikeMemoryService } from './unlikeMemory.service';

import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { IMemoryLikeRepositorySymbol } from '@/module/event/repositories/memoryLike.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { FakeMemoryLikeRepository } from '@/module/event/repositories/tests/repositories/fakeMemoryLike.repository';

describe('UnlikeMemoryService', () => {
  let service: UnlikeMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const memoryLikeRepoMock = new FakeMemoryLikeRepository();

  const guestId = faker.string.uuid();
  const event = fakeEvent({ likesEnabled: true });
  const eventId = event.id.toValue();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UnlikeMemoryService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IMemoryLikeRepositorySymbol, useValue: memoryLikeRepoMock },
      ],
    }).compile();

    service = module.get(UnlikeMemoryService);

    jest.resetAllMocks();
  });

  it('should remove the like and return the decremented count', async () => {
    const memory = fakeMemory({ eventId, likeCount: 5 });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.remove.mockResolvedValueOnce(true);
    memoryRepoMock.incrementLikeCount.mockResolvedValueOnce(4);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    expect(memoryLikeRepoMock.remove).toHaveBeenCalledWith(memory.id, guestId);
    expect(memoryRepoMock.incrementLikeCount).toHaveBeenCalledWith(memory.id, -1);
    expect(result).toEqual({ id: memory.id.toValue(), likeCount: 4, likedByMe: false });
  });

  it('should not decrement when there was no like to remove', async () => {
    const memory = fakeMemory({ eventId, likeCount: 5 });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.remove.mockResolvedValueOnce(false);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    expect(memoryRepoMock.incrementLikeCount).not.toHaveBeenCalled();
    expect(result).toEqual({ id: memory.id.toValue(), likeCount: 5, likedByMe: false });
  });

  it('should not fail on the guest own photo', async () => {
    const memory = fakeMemory({ eventId, guestId, likeCount: 2 });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.remove.mockResolvedValueOnce(false);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    expect(result).toEqual({ id: memory.id.toValue(), likeCount: 2, likedByMe: false });
  });

  it('should refuse when likes are off for the event', async () => {
    const disabled = fakeEvent({ likesEnabled: false });

    await expect(service.execute({ memoryId: faker.string.uuid(), event: disabled, guestId })).rejects.toThrow(
      UnlikeMemoryErrors.LikesDisabled,
    );
    expect(memoryLikeRepoMock.remove).not.toHaveBeenCalled();
  });

  it('should refuse an anonymous guest', async () => {
    await expect(service.execute({ memoryId: faker.string.uuid(), event, guestId: undefined })).rejects.toThrow(
      UnlikeMemoryErrors.GuestNotIdentified,
    );
    expect(memoryLikeRepoMock.remove).not.toHaveBeenCalled();
  });

  it('should answer not found when the photo does not exist', async () => {
    memoryRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ memoryId: faker.string.uuid(), event, guestId })).rejects.toThrow(
      UnlikeMemoryErrors.MemoryNotFound,
    );
  });

  it('should answer not found for a photo of another event', async () => {
    const memory = fakeMemory({ eventId: faker.string.uuid() });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);

    await expect(service.execute({ memoryId: memory.id.toValue(), event, guestId })).rejects.toThrow(
      UnlikeMemoryErrors.MemoryNotFound,
    );
    expect(memoryLikeRepoMock.remove).not.toHaveBeenCalled();
  });

  it('should answer not found for a hidden photo', async () => {
    const memory = fakeMemory({ eventId, hidden: true });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);

    await expect(service.execute({ memoryId: memory.id.toValue(), event, guestId })).rejects.toThrow(
      UnlikeMemoryErrors.MemoryNotFound,
    );
    expect(memoryLikeRepoMock.remove).not.toHaveBeenCalled();
  });
});
