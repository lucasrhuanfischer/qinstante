import { Inject, Injectable } from '@nestjs/common';

import FindEventPlanErrors from './findEventPlan.error';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

@Injectable()
export class FindEventPlanService {
  constructor(@Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository) {}

  async execute() {
    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (!plan) {
      throw new FindEventPlanErrors.NotFound();
    }

    return plan;
  }
}
