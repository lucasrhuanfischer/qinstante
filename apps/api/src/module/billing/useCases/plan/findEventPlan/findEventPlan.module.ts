import { Module } from '@nestjs/common';

import { FindEventPlanController } from './findEventPlan.controller';
import { FindEventPlanService } from './findEventPlan.service';

import { PlanRepository } from '@/module/billing/repositories/implementations/plan.repository';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';

@Module({
  controllers: [FindEventPlanController],
  providers: [
    FindEventPlanService,
    {
      provide: IPlanRepositorySymbol,
      useClass: PlanRepository,
    },
  ],
})
export class FindEventPlanModule {}
