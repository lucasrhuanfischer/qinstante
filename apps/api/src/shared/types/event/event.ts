export enum EventStatusEnum {
  DRAFT = 'draft',
  PENDING_PAYMENT = 'pending_payment',
  PUBLISHED = 'published',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ChallengeModeEnum {
  DRAW = 'draw',
  LIST = 'list',
}

export enum EventAccessTypeEnum {
  GUEST = 'guest',
  OWNER = 'owner',
}
