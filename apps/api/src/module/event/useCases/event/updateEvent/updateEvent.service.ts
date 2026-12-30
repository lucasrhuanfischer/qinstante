import { Inject, Injectable } from '@nestjs/common';
import { differenceInDays, isBefore, isSameDay } from 'date-fns';

import { UpdateEventDTO } from './dto/updateEvent.dto';
import UpdateEventErrors from './updateEvent.error';

import Event from '@/module/event/domain/event/event';
import EventSlug from '@/module/event/domain/event/eventSlug';
import EventStatus from '@/module/event/domain/event/eventStatus';
import { AddAccessToEvent } from '@/module/event/domain/eventAccess/services/addAccessToEvent/addAccessToEvent.service';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import { SeedDefaultChallengesService } from '@/module/event/useCases/challenge/seedDefaultChallenges/seedDefaultChallenges.service';
import { ReplaceFileService } from '@/module/shared/domain/file/services/replaceFile/replaceFile.service';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { coalesce } from '@/shared/core/utils/undefinedHelpers';
import { endOfEventDay, MAX_EVENT_DAYS_RANGE, startOfEventDay } from '@/shared/utils';

@Injectable()
export class UpdateEventService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    private readonly replaceFileService: ReplaceFileService,
    private readonly addAccessToEvent: AddAccessToEvent,
    private readonly seedDefaultChallenges: SeedDefaultChallengesService,
  ) {}

  async execute(dto: UpdateEventDTO) {
    const currentEvent = await this.eventRepo.findCompleteById(dto.id);

    if (!currentEvent) {
      throw new UpdateEventErrors.NotFoundError();
    }

    const isOwner = currentEvent.userId.toValue() === dto.userId;

    if (!dto.isAdmin && !isOwner) {
      throw new UpdateEventErrors.NotFoundError();
    }

    if (!dto.isAdmin) {
      dto.userId = undefined;
      dto.availableUntil = undefined;
    }

    if (dto.userId) {
      const user = await this.userRepo.findById(dto.userId);

      if (!user) {
        throw new UpdateEventErrors.UserNotFound();
      }
    }

    const event = await this.buildEvent(dto, currentEvent);

    const rawId = await this.eventRepo.update(event);

    if (event.challengesEnabled && !currentEvent.challengesEnabled) {
      await this.seedDefaultChallenges.execute({ eventId: event.id, eventType: event.type });
    }

    return rawId;
  }

  private async buildEvent(dto: UpdateEventDTO, currentEvent: Event) {
    let eventStatus: EventStatus | undefined;
    let eventSlug: EventSlug | undefined;

    const availableUntil = coalesce(dto.availableUntil, currentEvent.availableUntil);
    const endAt = coalesce(dto.endAt, currentEvent.endAt);

    if (dto.availableUntil && !isSameDay(availableUntil, endAt) && isBefore(availableUntil, endAt)) {
      throw new UpdateEventErrors.InvalidAvailableUntil();
    }

    if (dto.status && dto.isAdmin) {
      eventStatus = EventStatus.create(dto.status);
    }

    if (!dto.isAdmin && dto.startAt && dto.endAt) {
      const daysRange = differenceInDays(new Date(dto.endAt), new Date(dto.startAt));

      if (daysRange > MAX_EVENT_DAYS_RANGE) {
        throw new UpdateEventErrors.InvalidEventDaysRange(MAX_EVENT_DAYS_RANGE);
      }
    }

    if (dto.slug) {
      eventSlug = EventSlug.create(dto.slug);

      const isChangingSlug = eventSlug.value !== currentEvent.slug.value;

      // A printed QR code points to the slug, so changing it would break every copy already distributed.
      if (isChangingSlug && !dto.isAdmin) {
        throw new UpdateEventErrors.SlugChangeNotAllowed();
      }

      const existingEvent = await this.eventRepo.findBySlug(eventSlug);

      if (existingEvent && !existingEvent.id.equals(currentEvent.id)) {
        throw new UpdateEventErrors.SlugAlreadyInUse(eventSlug);
      }
    }

    const event = Event.create(
      {
        userId: coalesce(UniqueEntityID.createOrUndefined(dto.userId), currentEvent.userId),
        name: coalesce(dto.name, currentEvent.name),
        description: coalesce(dto.description, currentEvent.description),
        status: coalesce(eventStatus, currentEvent.status),
        type: coalesce(dto.type, currentEvent.type),
        slug: coalesce(eventSlug, currentEvent.slug),
        startAt: startOfEventDay(coalesce(dto.startAt, currentEvent.startAt)),
        endAt: endOfEventDay(endAt),
        availableUntil: endOfEventDay(availableUntil),
        challengesEnabled: coalesce(dto.challengesEnabled, currentEvent.challengesEnabled),
        challengePrize: currentEvent.challengePrize,
        challengeMode: coalesce(dto.challengeMode, currentEvent.challengeMode),
        likesEnabled: coalesce(dto.likesEnabled, currentEvent.likesEnabled),
        config: currentEvent.config,
        accesses: currentEvent.accesses,
      },
      currentEvent.id,
    );

    this.addAccessToEvent.execute({ event });

    if (dto.image) {
      const oldFileId = currentEvent.file?.id.toValue();

      const { id } = await this.replaceFileService.execute({ oldFileId, file: dto.image });

      event.fileId = id;
    }

    return event;
  }
}
