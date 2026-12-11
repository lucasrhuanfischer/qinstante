import Event from '@/module/event/domain/event/event';

export interface GetGuestChallengeRankingDTO {
  event: Event;
  guestId?: string | null;
  now?: Date;
}
