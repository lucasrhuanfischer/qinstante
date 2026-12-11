import { Injectable } from '@nestjs/common';
import { EventGuestModel, Prisma } from '@prisma/client';

import EventGuest from '../../domain/eventGuest/eventGuest';
import EventGuestMapper from '../../mappers/eventGuest.mapper';
import { IEventGuestRepository } from '../eventGuest.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

@Injectable()
export class EventGuestRepository
  extends BaseRepository<'eventGuestModel', EventGuest, EventGuestModel>
  implements IEventGuestRepository
{
  mapper = EventGuestMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('eventGuestModel', prisma, als);
  }

  async listByEvent(eventId: GenericId): Promise<EventGuest[]> {
    const guests = await this.manager().findMany({
      where: { eventId: UniqueEntityID.raw(eventId) },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return guests.map(this.mapper.toDomain);
  }

  async countByEvent(eventId: GenericId): Promise<number> {
    return this.manager().count({ where: { eventId: UniqueEntityID.raw(eventId) } });
  }

  async findByEventAndPhone(eventId: GenericId, phone: string): Promise<EventGuest | null> {
    const eventGuest = await this.manager().findFirst({
      where: { eventId: UniqueEntityID.raw(eventId), phone },
    });

    return this.mapper.toDomainOrNull(eventGuest);
  }

  async createIfAbsent(guest: EventGuest): Promise<EventGuest | null> {
    try {
      return await this.create(guest);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === UNIQUE_CONSTRAINT_VIOLATION) {
        return null;
      }

      throw error;
    }
  }

  async reserveReentryAttempt(id: GenericId, now: Date, windowStart: Date): Promise<number> {
    const rawId = UniqueEntityID.raw(id);

    await this.manager().updateMany({
      where: {
        id: rawId,
        OR: [{ lastReentryAttemptAt: null }, { lastReentryAttemptAt: { lt: windowStart } }],
      },
      data: { reentryAttempts: 0 },
    });

    const { reentryAttempts } = await this.manager().update({
      where: { id: rawId },
      data: { reentryAttempts: { increment: 1 }, lastReentryAttemptAt: now },
      select: { reentryAttempts: true },
    });

    return reentryAttempts;
  }

  async resetReentryAttempts(id: GenericId): Promise<void> {
    await this.manager().update({
      where: { id: UniqueEntityID.raw(id) },
      data: { reentryAttempts: 0 },
    });
  }

  async anonymizeExpired(referenceDate: Date): Promise<number> {
    const { count } = await this.manager().updateMany({
      where: {
        phone: { not: null },
        event: { OR: [{ availableUntil: { lt: referenceDate } }, { deletedAt: { not: null } }] },
      },
      data: { phone: null, anonymizedAt: new Date() },
    });

    return count;
  }
}
