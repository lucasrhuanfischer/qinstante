import MemoryLike from '@/module/event/domain/memoryLike/memoryLike';
import { IMemoryLikeRepository } from '@/module/event/repositories/memoryLike.repository.interface';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeMemoryLikeRepository extends FakeBaseRepository<MemoryLike> implements IMemoryLikeRepository {
  add = jest.fn();
  remove = jest.fn();
  findLikedMemoryIds = jest.fn();
}
