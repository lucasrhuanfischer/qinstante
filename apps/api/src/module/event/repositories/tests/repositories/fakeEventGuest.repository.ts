import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import { IEventGuestRepository } from '@/module/event/repositories/eventGuest.repository.interface';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeEventGuestRepository extends FakeBaseRepository<EventGuest> implements IEventGuestRepository {
  listByEvent = jest.fn();
  countByEvent = jest.fn();
  findByEventAndPhone = jest.fn();
  createIfAbsent = jest.fn();
  reserveReentryAttempt = jest.fn();
  resetReentryAttempts = jest.fn();
  anonymizeExpired = jest.fn();
}
