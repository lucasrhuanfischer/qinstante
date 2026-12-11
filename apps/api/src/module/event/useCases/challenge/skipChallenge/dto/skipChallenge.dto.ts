import Event from '@/module/event/domain/event/event';

export interface SkipChallengeDTO {
  id: string;
  event: Event;
  guestId?: string | null;
  now?: Date;
}
