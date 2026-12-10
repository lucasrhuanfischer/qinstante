import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { addDays, subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { insertFakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum } from '@/shared/types/event/event';

async function setupGuest({ ended = false } = {}) {
  const now = new Date();
  const owner = await getAuthenticatedUser(uuid());
  const event = await insertFakeEvent({
    userId: owner.userId,
    status: EventStatusEnum.IN_PROGRESS,
    startAt: subDays(now, ended ? 3 : 1),
    endAt: ended ? subDays(now, 1) : addDays(now, 1),
    availableUntil: addDays(now, 30),
    challengesEnabled: true,
  });

  const challenges = await Promise.all(
    Array.from({ length: 5 }, () => insertFakeChallenge({ eventId: event.id })),
  );
  const guest = await insertFakeEventGuest({ eventId: event.id });
  const { accessToken } = await getAuthenticatedEvent(event.id, owner.userId, guest.id);

  return { event, challenges, guest, accessToken };
}

describe('FindCurrentChallengeController (e2e)', () => {
  describe('GET /v1/challenge/current', () => {
    it('should create one queue row per challenge even with two simultaneous first requests', async () => {
      const { challenges, guest, accessToken } = await setupGuest();

      const [first, second] = await Promise.all([
        request().get('/v1/challenge/current').set('event-token', accessToken),
        request().get('/v1/challenge/current').set('event-token', accessToken),
      ]);

      expect(first.status).toBe(HttpStatus.OK);
      expect(second.status).toBe(HttpStatus.OK);
      expect(first.body.data).toMatchObject({ enabled: true, state: 'active', identified: true, total: 5 });

      const rows = await prisma.guestChallengeQueueModel.findMany({ where: { guestId: guest.id } });
      expect(rows).toHaveLength(challenges.length);
      expect(new Set(rows.map((row) => row.challengeId)).size).toBe(challenges.length);
    });

    it('should report the finished state without a challenge after the event', async () => {
      const { accessToken } = await setupGuest({ ended: true });

      const result = await request()
        .get('/v1/challenge/current')
        .set('event-token', accessToken)
        .expect(HttpStatus.OK);

      expect(result.body.data).toMatchObject({ state: 'finished', challenge: null, total: 5 });
    });
  });

  describe('POST /v1/challenge/:id/skip', () => {
    it('should move the skipped challenge after every other one and return the next', async () => {
      const { guest, accessToken } = await setupGuest();

      const current = await request().get('/v1/challenge/current').set('event-token', accessToken);
      const skippedId = current.body.data.challenge.id;

      const result = await request()
        .post(`/v1/challenge/${skippedId}/skip`)
        .set('event-token', accessToken)
        .expect(HttpStatus.OK);

      expect(result.body.data.challenge.id).not.toBe(skippedId);

      const rows = await prisma.guestChallengeQueueModel.findMany({ where: { guestId: guest.id } });
      const skipped = rows.find((row) => row.challengeId === skippedId);
      const others = rows.filter((row) => row.challengeId !== skippedId);
      expect(others.every((row) => row.position < skipped.position)).toBe(true);
    });

    it('should answer 403 after the event ends', async () => {
      const { challenges, accessToken } = await setupGuest({ ended: true });

      await request()
        .post(`/v1/challenge/${challenges[0].id}/skip`)
        .set('event-token', accessToken)
        .expect(HttpStatus.FORBIDDEN);
    });

    it('should answer 400 to an anonymous guest', async () => {
      const { event, challenges } = await setupGuest();
      const { accessToken } = await getAuthenticatedEvent(event.id, event.userId);

      const result = await request()
        .post(`/v1/challenge/${challenges[0].id}/skip`)
        .set('event-token', accessToken)
        .expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('Informe seu nome e telefone para participar dos desafios.');
    });
  });
});
