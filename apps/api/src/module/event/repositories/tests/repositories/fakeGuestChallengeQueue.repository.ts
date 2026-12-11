import GuestChallengeQueueItem from '@/module/event/domain/challenge/guestChallengeQueueItem';
import { IGuestChallengeQueueRepository } from '@/module/event/repositories/guestChallengeQueue.repository.interface';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeGuestChallengeQueueRepository
  extends FakeBaseRepository<GuestChallengeQueueItem>
  implements IGuestChallengeQueueRepository
{
  listByGuest = jest.fn();
  appendMany = jest.fn();
  moveToEnd = jest.fn();
}
