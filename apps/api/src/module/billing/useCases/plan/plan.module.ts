import { Module } from '@nestjs/common';

import { FindEventPlanModule } from './findEventPlan/findEventPlan.module';
import { FindPlanByIdModule } from './findPlanById/findPlanById.module';
import { ListPlansModule } from './listPlans/listPlans.module';
import { UpdatePlanModule } from './updatePlan/updatePlan.module';

@Module({
  imports: [FindEventPlanModule, FindPlanByIdModule, ListPlansModule, UpdatePlanModule],
})
export class PlanModule {}
