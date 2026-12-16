import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import LikeMemoryErrors from './likeMemory.error';
import { LikeMemoryService } from './likeMemory.service';

import MemoryLike from '@/module/event/domain/memoryLike/memoryLike';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { IMemoryLikeRepositorySymbol } from '@/module/event/repositories/memoryLike.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { FakeMemoryLikeRepository } from '@/module/event/repositories/tests/repositories/fakeMemoryLike.repository';

describe('LikeMemoryService', () => {
  let service: LikeMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const memoryLikeRepoMock = new FakeMemoryLikeRepository();

  const guestId = faker.string.uuid();
  const event = fakeEvent({ likesEnabled: true });
  const eventId = event.id.toValue();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LikeMemoryService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IMemoryLikeRepositorySymbol, useValue: memoryLikeRepoMock },
      ],
    }).compile();

    service = module.get(LikeMemoryService);

    jest.resetAllMocks();
  });

  it('should record the first like and return the incremented count', async () => {
    const memory = fakeMemory({ eventId, guestId: faker.string.uuid(), likeCount: 12 });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.add.mockResolvedValueOnce(true);
    memoryRepoMock.incrementLikeCount.mockResolvedValueOnce(13);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    const like: MemoryLike = memoryLikeRepoMock.add.mock.calls[0][0];
    expect(like.memoryId.equals(memory.id)).toBe(true);
    expect(like.guestId.toValue()).toBe(guestId);
    expect(memoryRepoMock.incrementLikeCount).toHaveBeenCalledWith(memory.id, 1);
    expect(result).toEqual({ id: memory.id.toValue(), likeCount: 13, likedByMe: true });
  });

  it('should not count a repeated like twice', async () => {
    const memory = fakeMemory({ eventId, likeCount: 4 });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.add.mockResolvedValueOnce(false);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    expect(memoryRepoMock.incrementLikeCount).not.toHaveBeenCalled();
    expect(result).toEqual({ id: memory.id.toValue(), likeCount: 4, likedByMe: true });
  });

  it('should let the guest like an anonymous photo', async () => {
    const memory = fakeMemory({ eventId });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryLikeRepoMock.add.mockResolvedValueOnce(true);
    memoryRepoMock.incrementLikeCount.mockResolvedValueOnce(1);

    const result = await service.execute({ memoryId: memory.id.toValue(), event, guestId });

    expect(result.likeCount).toBe(1);
  });

  it('should refuse when likes are off for the event', async () => {
    const disabled = fakeEvent({ likesEnabled: false });

    await expect(service.execute({ memoryId: faker.string.uuid(), event: disabled, guestId })).rejects.toThrow(
      LikeMemoryErrors.LikesDisabled,
    );
    expect(memoryRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should refuse an anonymous guest', async () => {
    await expect(service.execute({ memoryId: faker.string.uuid(), event, guestId: null })).rejects.toThrow(
      LikeMemoryErrors.GuestNotIdentified,
    );
    expect(memoryRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should answer not found when the photo does not exist', async () => {
    memoryRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ memoryId: faker.string.uuid(), event, guestId })).rejects.toThrow(
      LikeMemoryErrors.MemoryNotFound,
    );
    expect(memoryLikeRepoMock.add).not.toHaveBeenCalled();
  });

  it('should answer not found for a photo of another event', async () => {
    const memory = fakeMemory({ eventId: faker.string.uuid() });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);

    await expect(service.execute({ memoryId: memory.id.toValue(), event, guestId })).rejects.toThrow(
      LikeMemoryErrors.MemoryNotFound,
    );
    expect(memoryLikeRepoMock.add).not.toHaveBeenCalled();
  });

  it('should answer not found for a hidden photo', async () => {
    const memory = fakeMemory({ eventId, hidden: true });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);

    await expect(service.execute({ memoryId: memory.id.toValue(), event, guestId })).rejects.toThrow(
      LikeMemoryErrors.MemoryNotFound,
    );
    expect(memoryLikeRepoMock.add).not.toHaveBeenCalled();
  });

  it('should refuse a like on the guest own photo', async () => {
    const memory = fakeMemory({ eventId, guestId });
    memoryRepoMock.findById.mockResolvedValueOnce(memory);

    await expect(service.execute({ memoryId: memory.id.toValue(), event, guestId })).rejects.toThrow(
      LikeMemoryErrors.OwnMemory,
    );
    expect(memoryLikeRepoMock.add).not.toHaveBeenCalled();
    expect(memoryRepoMock.incrementLikeCount).not.toHaveBeenCalled();
  });
});
