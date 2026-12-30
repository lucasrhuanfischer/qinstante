import { HttpStatus } from '@nestjs/common';

import { upsertEventBasicPlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { request } from '@/shared/test/utils';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

describe('FindEventPlanController (e2e)', () => {
  describe('GET /v1/plan/event', () => {
    it('should return the event plan with its price without authentication', async () => {
      const plan = await upsertEventBasicPlan();

      const response = await request().get('/v1/plan/event').expect(HttpStatus.OK);

      expect(response.body.data.type).toBe(PlanTypeEnum.EVENT_BASIC);
      expect(response.body.data.price).toBe(plan.price);
    });
  });
});
