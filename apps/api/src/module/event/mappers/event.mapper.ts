import { EventModel } from '@prisma/client';

import EventAccessMapper, { EventAccessModelWithRelations } from './eventAccess.mapper';
import EventConfigMapper, { EventConfigModelWithRelations } from './eventConfig.mapper';
import MemoryMapper, { MemoryModelWithRelations } from './memory.mapper';

import Event from '../domain/event/event';
import EventSlug from '../domain/event/eventSlug';
import EventStatus from '../domain/event/eventStatus';
import { EventAccesses } from '../domain/eventAccess/eventAccesses';
import { Memories } from '../domain/memory/memories';
import { EventDTO } from '../dto/event.dto';

import PaymentMapper, { PaymentModelWithRelations } from '@/module/billing/mappers/payment.mapper';
import FileMapper, { FileModelWithRelations } from '@/module/shared/mappers/file.mapper';
import { UserModelWithRelations } from '@/module/user/mappers/user.mapper';
import UserMapper from '@/module/user/mappers/user.mapper';
import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { ChallengeModeEnum, EventStatusEnum, EventTypeEnum } from '@/shared/types/event/event';

export interface EventModelWithRelations extends EventModel {
  config?: EventConfigModelWithRelations;
  accesses?: EventAccessModelWithRelations[];
  file?: FileModelWithRelations;
  user?: UserModelWithRelations;
  memories?: MemoryModelWithRelations[];
  payment?: PaymentModelWithRelations;
}

class BaseEventMapper extends Mapper<Event, EventModelWithRelations, EventDTO> {
  toDomain(event: EventModelWithRelations): Event {
    return Event.create(
      {
        name: event.name,
        userId: new UniqueEntityID(event.userId),
        fileId: UniqueEntityID.createOrUndefined(event.fileId),
        paymentId: UniqueEntityID.createOrUndefined(event.paymentId),
        couponId: UniqueEntityID.createOrUndefined(event.couponId),
        slug: EventSlug.create(event.slug),
        status: EventStatus.create(event.status as EventStatusEnum),
        type: event.type as EventTypeEnum,
        description: event.description,
        startAt: event.startAt,
        endAt: event.endAt,
        availableUntil: event.availableUntil,
        completedAt: event.completedAt,
        termsVersion: event.termsVersion,
        termsAcceptedAt: event.termsAcceptedAt,
        challengesEnabled: event.challengesEnabled,
        challengePrize: event.challengePrize,
        challengeMode: event.challengeMode as ChallengeModeEnum,
        likesEnabled: event.likesEnabled,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        deletedAt: event.deletedAt,
        config: EventConfigMapper.toDomainOrUndefined(event.config),
        accesses: EventAccesses.create(event.accesses?.map(EventAccessMapper.toDomain)),
        file: FileMapper.toDomainOrUndefined(event.file),
        user: UserMapper.toDomainOrUndefined(event.user),
        memories: Memories.create(event.memories?.map(MemoryMapper.toDomain)),
        payment: PaymentMapper.toDomainOrUndefined(event.payment),
      },
      new UniqueEntityID(event.id),
    );
  }

  toPersistence(event: Event): EventModel {
    return {
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      fileId: event.fileId?.toValue(),
      paymentId: event.paymentId?.toValue(),
      couponId: event.couponId?.toValue(),
      name: event.name,
      slug: event.slug.value,
      status: event.status.value,
      type: event.type,
      description: event.description,
      startAt: event.startAt,
      endAt: event.endAt,
      availableUntil: event.availableUntil,
      completedAt: event.completedAt,
      termsVersion: event.termsVersion,
      termsAcceptedAt: event.termsAcceptedAt,
      challengesEnabled: event.challengesEnabled,
      challengePrize: event.challengePrize,
      challengeMode: event.challengeMode,
      likesEnabled: event.likesEnabled,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      deletedAt: event.deletedAt,
    };
  }

  toDTO(event: Event): EventDTO {
    return {
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      fileId: event.fileId?.toValue(),
      paymentId: event.paymentId?.toValue(),
      name: event.name,
      slug: event.slug.value,
      status: event.status.value,
      type: event.type,
      description: event.description,
      startAt: event.startAt,
      endAt: event.endAt,
      availableUntil: event.availableUntil,
      completedAt: event.completedAt,
      challengesEnabled: event.challengesEnabled,
      challengePrize: event.challengePrize ?? null,
      challengeMode: event.challengeMode,
      likesEnabled: event.likesEnabled,
      totalMemories: event.totalMemories,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      deletedAt: event.deletedAt,
      config: EventConfigMapper.toDTOOrUndefined(event.config),
      guestAccess: EventAccessMapper.toDTOOrUndefined(event.guestAccess),
      file: FileMapper.toDTOOrUndefined(event.file),
      user: UserMapper.toDTOOrUndefined(event.user),
      memories: event.memories.items.map(MemoryMapper.toDTO),
      payment: PaymentMapper.toDTOOrUndefined(event.payment),
    };
  }
}

const EventMapper = new BaseEventMapper();

export default EventMapper;
