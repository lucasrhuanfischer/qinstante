import Challenge from '@/module/event/domain/challenge/challenge';
import { IChallengeRepository } from '@/module/event/repositories/challenge.repository.interface';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeChallengeRepository extends FakeBaseRepository<Challenge> implements IChallengeRepository {
  listByEvent = jest.fn();
  findByIdAndEvent = jest.fn();
  countByEvent = jest.fn();
  countByEventIncludingDeleted = jest.fn();
}
