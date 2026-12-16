import Event from '@/module/event/domain/event/event';

export interface UnlikeMemoryDTO {
  memoryId: string;
  event: Event;
  guestId?: string | null;
}
