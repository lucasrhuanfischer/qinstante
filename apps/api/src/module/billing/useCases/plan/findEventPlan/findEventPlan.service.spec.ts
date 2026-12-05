import FindEventPlanErrors from './findEventPlan.error';
import { FindEventPlanService } from './findEventPlan.service';

import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

describe('FindEventPlanService', () => {
  const planRepoMock = new FakePlanRepository();
  const service = new FindEventPlanService(planRepoMock);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return the enabled event plan', async () => {
    const plan = fakePlan();
    planRepoMock.findByType.mockResolvedValueOnce(plan);

    const result = await service.execute();

    expect(planRepoMock.findByType).toHaveBeenCalledWith(PlanTypeEnum.EVENT_BASIC);
    expect(result).toBe(plan);
  });

  it('should throw not found when there is no enabled event plan', async () => {
    planRepoMock.findByType.mockResolvedValueOnce(null);

    await expect(service.execute()).rejects.toThrow(FindEventPlanErrors.NotFound);
  });
});
