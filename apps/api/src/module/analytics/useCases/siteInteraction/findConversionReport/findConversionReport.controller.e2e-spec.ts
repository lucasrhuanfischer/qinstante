import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';
import { UserTypeEnum } from '@/shared/types/user';

const DAY = '2020-05-10';
// 23h30 de 10/05 em Brasília já é dia 11 em UTC.
const LATE_NIGHT = new Date('2020-05-11T02:30:00.000Z');
const PERIOD = { startDate: `${DAY}T03:00:00.000Z`, endDate: `${DAY}T03:00:00.000Z` };

async function createUser(type = UserTypeEnum.COMMON) {
  return prisma.userModel.create({
    data: { name: 'QA', email: `${uuid()}@example.com`, password: 'x', type, createdAt: LATE_NIGHT },
  });
}

async function createEvent(userId: string, planId: string, paymentStatus?: string) {
  const payment = paymentStatus
    ? await prisma.paymentModel.create({
        data: {
          integrator: 'stripe',
          integratorId: uuid(),
          planId,
          status: paymentStatus,
          amount: 100,
          paymentUrl: 'x',
        },
      })
    : undefined;

  await prisma.eventModel.create({
    data: {
      userId,
      paymentId: payment?.id,
      name: 'QA',
      slug: uuid(),
      startAt: LATE_NIGHT,
      endAt: LATE_NIGHT,
      availableUntil: LATE_NIGHT,
      createdAt: LATE_NIGHT,
    },
  });
}

describe('Site interactions (e2e)', () => {
  it('should register an anonymous interaction and reject unknown values', async () => {
    const sessionId = uuid();

    await request()
      .post('/v1/site-interaction')
      .send({ sessionId, type: 'create_event_click', source: 'hero' })
      .expect(HttpStatus.NO_CONTENT);

    expect(await prisma.siteInteractionModel.findMany({ where: { sessionId } })).toEqual([
      expect.objectContaining({ type: 'create_event_click', source: 'hero' }),
    ]);

    await request()
      .post('/v1/site-interaction')
      .send({ sessionId, type: 'anything', source: 'hero' })
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('should only show the report to admins', async () => {
    const organizer = await getAuthenticatedUser(uuid());

    await request().get('/v1/site-interaction/report').query(PERIOD).expect(HttpStatus.UNAUTHORIZED);
    await request()
      .get('/v1/site-interaction/report')
      .query(PERIOD)
      .set('authorization', `Bearer ${organizer.accessToken}`)
      .expect(HttpStatus.FORBIDDEN);
  });

  it('should report the funnel of the day, ignoring admin data', async () => {
    const admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    const session = uuid();
    const row = (sessionId: string, type: SiteInteractionTypeEnum, source: SiteInteractionSourceEnum) => ({
      sessionId,
      type,
      source,
      createdAt: LATE_NIGHT,
    });

    await prisma.siteInteractionModel.createMany({
      data: [
        row(session, SiteInteractionTypeEnum.PAGE_VIEW, SiteInteractionSourceEnum.HOME),
        row(uuid(), SiteInteractionTypeEnum.PAGE_VIEW, SiteInteractionSourceEnum.HOME),
        row(uuid(), SiteInteractionTypeEnum.PAGE_VIEW, SiteInteractionSourceEnum.SIGN_UP_PAGE),
        row(session, SiteInteractionTypeEnum.CREATE_EVENT_CLICK, SiteInteractionSourceEnum.HERO),
        row(session, SiteInteractionTypeEnum.CREATE_EVENT_CLICK, SiteInteractionSourceEnum.HERO),
        {
          ...row(uuid(), SiteInteractionTypeEnum.PAGE_VIEW, SiteInteractionSourceEnum.HOME),
          createdAt: new Date('2020-05-11T03:00:00.000Z'),
        },
      ],
    });

    const plan = await prisma.planModel.create({ data: { type: uuid(), price: 100 } });
    const customer = await createUser();
    const owner = await createUser(UserTypeEnum.ADMIN);
    await createEvent(customer.id, plan.id, 'approved');
    await createEvent(customer.id, plan.id, 'pending');
    await createEvent(customer.id, plan.id, 'expired');
    await createEvent(customer.id, plan.id);
    await createEvent(owner.id, plan.id, 'approved');

    const { body } = await request()
      .get('/v1/site-interaction/report')
      .query(PERIOD)
      .set('authorization', `Bearer ${admin.accessToken}`)
      .expect(HttpStatus.OK);

    const totals = {
      visits: 2,
      createEventSessions: 1,
      createEventClicks: 2,
      accounts: 1,
      events: 4,
      paidEvents: 1,
      unpaidEvents: 2,
      freeEvents: 1,
    };
    expect(body.data.totals).toEqual(totals);
    expect(body.data.days).toEqual([{ date: DAY, ...totals }]);
    expect(body.data.interactions).toContainEqual({
      type: 'create_event_click',
      source: 'hero',
      sessions: 1,
      total: 2,
    });
  });
});
