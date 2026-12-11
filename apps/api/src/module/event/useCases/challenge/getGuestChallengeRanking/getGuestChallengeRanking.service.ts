import { Inject, Injectable } from '@nestjs/common';

import { GetGuestChallengeRankingDTO } from './dto/getGuestChallengeRanking.dto';

import { GUEST_RANKING_TOP_SIZE } from '@/module/event/domain/challenge/challenge.consts';
import { pointsToPodium } from '@/module/event/domain/challenge/services/pointsToPodium';
import { rankChallengeGuests } from '@/module/event/domain/challenge/services/rankChallengeGuests';
import { GuestChallengeRankingDTO, GuestRankingSelfDTO } from '@/module/event/dto/challengeRanking.dto';
import {
  IEventGuestRepository,
  IEventGuestRepositorySymbol,
} from '@/module/event/repositories/eventGuest.repository.interface';
import {
  IMemoryRepository,
  IMemoryRepositorySymbol,
} from '@/module/event/repositories/memory.repository.interface';

@Injectable()
export class GetGuestChallengeRankingService {
  constructor(
    @Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository,
    @Inject(IEventGuestRepositorySymbol) private readonly eventGuestRepo: IEventGuestRepository,
  ) {}

  async execute({
    event,
    guestId,
    now = new Date(),
  }: GetGuestChallengeRankingDTO): Promise<GuestChallengeRankingDTO> {
    const state = event.challengeWindow(now);

    if (!event.challengesEnabled) {
      return { enabled: false, state, prize: null, top: [], me: null };
    }

    const ranked = rankChallengeGuests(await this.memoryRepo.listChallengeCompletions(event.id));
    const topRanked = ranked.slice(0, GUEST_RANKING_TOP_SIZE);

    const topGuests = topRanked.length
      ? await this.eventGuestRepo.findByIds(topRanked.map((entry) => entry.guestId))
      : [];
    const nameById = new Map(topGuests.map((guest) => [guest.id.toValue(), guest.name.publicName]));

    const top = topRanked
      .filter((entry) => nameById.has(entry.guestId))
      .map((entry) => ({ position: entry.position, name: nameById.get(entry.guestId), points: entry.points }));

    return {
      enabled: true,
      state,
      prize: event.challengePrize || null,
      top,
      me: await this.findSelf(event.id.toValue(), guestId, ranked),
    };
  }

  private async findSelf(
    eventId: string,
    guestId: string | null | undefined,
    ranked: ReturnType<typeof rankChallengeGuests>,
  ): Promise<GuestRankingSelfDTO | null> {
    if (!guestId) return null;

    const guest = await this.eventGuestRepo.findById(guestId);

    if (!guest || guest.isDisqualified || guest.eventId.toValue() !== eventId) return null;

    const entry = ranked.find((rankedGuest) => rankedGuest.guestId === guestId);

    return {
      position: entry?.position ?? null,
      points: entry?.points ?? 0,
      name: guest.name.publicName,
      pointsToPodium: pointsToPodium(ranked, guestId),
    };
  }
}
