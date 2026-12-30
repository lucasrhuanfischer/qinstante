import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

export class SiteInteractionDTO {
  id: string;
  sessionId: string;
  type: SiteInteractionTypeEnum;
  source: SiteInteractionSourceEnum;
  createdAt: Date;
}
