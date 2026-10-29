import { HttpStatus } from '@nestjs/common';

import {
  EVENT_BASIC_PLAN_FOR_TESTS,
  upsertEventBasicPlan,
} from '@/module/billing/repositories/tests/entities/fakePlan';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

describe('FindCurrentPlanController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
    await upsertEventBasicPlan();
  });

  describe('GET /v1/plan/current', () => {
    it('should return the plan charged per event', async () => {
      const response = await request()
        .get('/v1/plan/current')
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.data).toMatchObject({
        type: PlanTypeEnum.EVENT_BASIC,
        price: EVENT_BASIC_PLAN_FOR_TESTS.price,
        accessDays: EVENT_BASIC_PLAN_FOR_TESTS.accessDays,
        enabled: true,
      });
    });

    it('should return 401 without a token', async () => {
      await request().get('/v1/plan/current').expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
