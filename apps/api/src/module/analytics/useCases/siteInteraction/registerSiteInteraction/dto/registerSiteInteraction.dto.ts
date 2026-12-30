import { ValidatedEnum, ValidatedUUID } from '@/shared/decorators';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

export class RegisterSiteInteractionDTO {
  @ValidatedUUID('sessão')
  sessionId: string;

  @ValidatedEnum('tipo da interação', SiteInteractionTypeEnum)
  type: SiteInteractionTypeEnum;

  @ValidatedEnum('origem da interação', SiteInteractionSourceEnum)
  source: SiteInteractionSourceEnum;
}
