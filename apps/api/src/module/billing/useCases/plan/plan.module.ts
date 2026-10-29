import { Module } from '@nestjs/common';

import { FindCurrentPlanModule } from './findCurrentPlan/findCurrentPlan.module';
import { FindPlanByIdModule } from './findPlanById/findPlanById.module';
import { ListPlansModule } from './listPlans/listPlans.module';
import { UpdatePlanModule } from './updatePlan/updatePlan.module';

@Module({
  imports: [FindCurrentPlanModule, FindPlanByIdModule, ListPlansModule, UpdatePlanModule],
})
export class PlanModule {}
