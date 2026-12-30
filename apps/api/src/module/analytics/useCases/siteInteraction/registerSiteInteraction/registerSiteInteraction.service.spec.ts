import { v4 as uuid } from 'uuid';

import { RegisterSiteInteractionService } from './registerSiteInteraction.service';

import { FakeSiteInteractionRepository } from '@/module/analytics/repositories/tests/repositories/fakeSiteInteraction.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

describe('RegisterSiteInteractionService', () => {
  const siteInteractionRepo = new FakeSiteInteractionRepository();
  const service = new RegisterSiteInteractionService(siteInteractionRepo);

  beforeEach(() => jest.clearAllMocks());

  it('should save the interaction', async () => {
    const sessionId = uuid();

    await service.execute({
      sessionId,
      type: SiteInteractionTypeEnum.CREATE_EVENT_CLICK,
      source: SiteInteractionSourceEnum.HERO,
    });

    const [saved] = siteInteractionRepo.create.mock.calls[0];
    expect(saved.sessionId.toValue()).toBe(sessionId);
    expect(saved.type).toBe(SiteInteractionTypeEnum.CREATE_EVENT_CLICK);
    expect(saved.source).toBe(SiteInteractionSourceEnum.HERO);
  });

  it('should reject an interaction without source', async () => {
    await expect(
      service.execute({ sessionId: uuid(), type: SiteInteractionTypeEnum.PAGE_VIEW, source: undefined }),
    ).rejects.toThrow(GenericErrors.InvalidParam);
    expect(siteInteractionRepo.create).not.toHaveBeenCalled();
  });
});
