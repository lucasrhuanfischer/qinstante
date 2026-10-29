import { Test, TestingModule } from '@nestjs/testing';

import FindCurrentPlanErrors from './findCurrentPlan.error';
import { FindCurrentPlanService } from './findCurrentPlan.service';

import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

describe('FindCurrentPlanService', () => {
  let service: FindCurrentPlanService;

  const planRepoMock = new FakePlanRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FindCurrentPlanService, { provide: IPlanRepositorySymbol, useValue: planRepoMock }],
    }).compile();

    service = module.get<FindCurrentPlanService>(FindCurrentPlanService);
    jest.clearAllMocks();
  });

  it('should return the enabled plan charged per event', async () => {
    const plan = fakePlan({ price: 14990, accessDays: 30 });

    planRepoMock.findByType.mockResolvedValueOnce(plan);

    const result = await service.execute();

    expect(planRepoMock.findByType).toHaveBeenCalledWith(PlanTypeEnum.EVENT_BASIC);
    expect(result).toBe(plan);
  });

  it('should throw PlanNotFound when there is no enabled plan', async () => {
    planRepoMock.findByType.mockResolvedValueOnce(null);

    await expect(service.execute()).rejects.toThrow(FindCurrentPlanErrors.PlanNotFound);
  });
});
