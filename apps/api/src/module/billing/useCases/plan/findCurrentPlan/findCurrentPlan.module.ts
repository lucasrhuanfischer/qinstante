import { Module } from '@nestjs/common';

import { FindCurrentPlanController } from './findCurrentPlan.controller';
import { FindCurrentPlanService } from './findCurrentPlan.service';

import { PlanRepository } from '@/module/billing/repositories/implementations/plan.repository';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';

@Module({
  controllers: [FindCurrentPlanController],
  providers: [
    FindCurrentPlanService,
    {
      provide: IPlanRepositorySymbol,
      useClass: PlanRepository,
    },
  ],
})
export class FindCurrentPlanModule {}
