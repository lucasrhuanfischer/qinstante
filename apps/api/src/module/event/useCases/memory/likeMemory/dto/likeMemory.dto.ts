import Event from '@/module/event/domain/event/event';

export interface LikeMemoryDTO {
  memoryId: string;
  event: Event;
  guestId?: string | null;
}
