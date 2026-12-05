import { HttpStatus } from '@nestjs/common';

import { upsertEventBasicPlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

describe('FindEventPlanController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
  });

  describe('GET /v1/plan/event', () => {
    it('should return the event plan with its price for a common user', async () => {
      const plan = await upsertEventBasicPlan();

      const response = await request()
        .get('/v1/plan/event')
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data.type).toBe(PlanTypeEnum.EVENT_BASIC);
      expect(response.body.data.price).toBe(plan.price);
    });

    it('should require authentication', async () => {
      await request().get('/v1/plan/event').expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
