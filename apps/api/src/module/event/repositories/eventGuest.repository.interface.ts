import EventGuest from '../domain/eventGuest/eventGuest';

import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface IEventGuestRepository extends IBaseRepository<EventGuest> {
  listByEvent(eventId: GenericId): Promise<EventGuest[]>;
  countByEvent(eventId: GenericId): Promise<number>;
  findByEventAndPhone(eventId: GenericId, phone: string): SingleEntityResponse<EventGuest>;
  createIfAbsent(guest: EventGuest): SingleEntityResponse<EventGuest>;
  reserveReentryAttempt(id: GenericId, now: Date, windowStart: Date): Promise<number>;
  resetReentryAttempts(id: GenericId): Promise<void>;
  anonymizeExpired(referenceDate: Date): Promise<number>;
}

export const IEventGuestRepositorySymbol = Symbol('IEventGuestRepository');
