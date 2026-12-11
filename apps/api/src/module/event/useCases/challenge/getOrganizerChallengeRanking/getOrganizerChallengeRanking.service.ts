import { Inject, Injectable } from '@nestjs/common';

import { GetOrganizerChallengeRankingDTO } from './dto/getOrganizerChallengeRanking.dto';
import GetOrganizerChallengeRankingErrors from './getOrganizerChallengeRanking.error';

import { ORGANIZER_RANKING_PODIUM_SIZE } from '@/module/event/domain/challenge/challenge.consts';
import { rankChallengeGuests } from '@/module/event/domain/challenge/services/rankChallengeGuests';
import EventGuest from '@/module/event/domain/eventGuest/eventGuest';
import {
  OrganizerChallengeRankingDTO,
  OrganizerRankingEntryDTO,
} from '@/module/event/dto/challengeRanking.dto';
import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';

@Injectable()
export class GetOrganizerChallengeRankingService {
  constructor(
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
    @Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository,
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
  ) {}

  async execute(dto: GetOrganizerChallengeRankingDTO): Promise<OrganizerChallengeRankingDTO> {
    const event = await this.eventRepo.findById(dto.eventId);

    if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) {
      throw new GetOrganizerChallengeRankingErrors.EventNotFound();
    }

    const [guests, completions] = await Promise.all([
      this.eventGuestRepo.listByEvent(event.id),
      this.memoryRepo.listChallengeCompletions(event.id, { includeDisqualified: true }),
    ]);

    const guestById = new Map(guests.map((guest) => [guest.id.toValue(), guest]));
    const isDisqualified = (guestId: string) => guestById.get(guestId)?.isDisqualified ?? false;

    const ranked = rankChallengeGuests(completions.filter((completion) => !isDisqualified(completion.guestId)));
    const disqualifiedPoints = rankChallengeGuests(
      completions.filter((completion) => isDisqualified(completion.guestId)),
    );

    const rankedIds = new Set(ranked.map((entry) => entry.guestId));
    const byName = (a: EventGuest, b: EventGuest) => a.name.value.localeCompare(b.name.value, 'pt-BR');

    const classified = ranked
      .filter((entry) => guestById.has(entry.guestId))
      .map((entry) =>
        this.toEntry(
          guestById.get(entry.guestId),
          entry.points,
          entry.position,
          entry.position <= ORGANIZER_RANKING_PODIUM_SIZE,
        ),
      );

    const withoutPoints = guests
      .filter((guest) => !guest.isDisqualified && !rankedIds.has(guest.id.toValue()))
      .sort(byName)
      .map((guest) => this.toEntry(guest, 0, null, false));

    const pointsOf = new Map(disqualifiedPoints.map((entry) => [entry.guestId, entry.points]));
    const disqualified = guests
      .filter((guest) => guest.isDisqualified)
      .sort((a, b) => (pointsOf.get(b.id.toValue()) ?? 0) - (pointsOf.get(a.id.toValue()) ?? 0) || byName(a, b))
      .map((guest) => this.toEntry(guest, pointsOf.get(guest.id.toValue()) ?? 0, null, false));

    return {
      enabled: event.challengesEnabled,
      prize: event.challengePrize || null,
      participants: [...classified, ...withoutPoints, ...disqualified],
    };
  }

  private toEntry(
    guest: EventGuest,
    points: number,
    position: number | null,
    showPhone: boolean,
  ): OrganizerRankingEntryDTO {
    return {
      guestId: guest.id.toValue(),
      name: guest.name.value,
      points,
      position,
      phone: showPhone ? (guest.phone?.value ?? null) : null,
      disqualified: guest.isDisqualified,
    };
  }
}
