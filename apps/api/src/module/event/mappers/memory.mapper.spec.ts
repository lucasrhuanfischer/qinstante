import { faker } from '@faker-js/faker';

import MemoryMapper from './memory.mapper';

import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';

describe('MemoryMapper', () => {
  const guestId = faker.string.uuid();

  it('should leave the like count out of the persisted fields', () => {
    const memory = fakeMemory({ likeCount: 7 });

    expect(MemoryMapper.toPersistence(memory)).not.toHaveProperty('likeCount');
  });

  it('should expose the like count with the viewer fields off by default', () => {
    const dto = MemoryMapper.toDTO(fakeMemory({ likeCount: 3 }));

    expect(dto).toMatchObject({ likeCount: 3, likedByMe: false, isMine: false });
    expect(dto).not.toHaveProperty('guestId');
  });

  it('should mark the photos the guest liked and the ones the guest sent', () => {
    const own = fakeMemory({ guestId });
    const liked = fakeMemory({ guestId: faker.string.uuid() });
    const viewer = { guestId, likedMemoryIds: new Set([liked.id.toValue()]) };

    expect(MemoryMapper.toViewerDTO(own, viewer)).toMatchObject({ isMine: true, likedByMe: false });
    expect(MemoryMapper.toViewerDTO(liked, viewer)).toMatchObject({ isMine: false, likedByMe: true });
  });

  it('should keep the viewer fields off without a guest session', () => {
    const memory = fakeMemory({ guestId });
    const viewer = { guestId: undefined, likedMemoryIds: new Set<string>() };

    expect(MemoryMapper.toViewerDTO(memory, viewer)).toMatchObject({ isMine: false, likedByMe: false });
  });
});
