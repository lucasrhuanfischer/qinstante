import Event from '@/module/event/domain/event/event';

export interface FindCurrentChallengeDTO {
  event: Event;
  guestId?: string | null;
  now?: Date;
}
