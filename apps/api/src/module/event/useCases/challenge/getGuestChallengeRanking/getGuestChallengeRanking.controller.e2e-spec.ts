import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { addDays, subDays, subMinutes } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { insertFakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum } from '@/shared/types/event/event';

async function setupRanking() {
  const now = new Date();
  const owner = await getAuthenticatedUser(uuid());
  const event = await insertFakeEvent({
    userId: owner.userId,
    status: EventStatusEnum.IN_PROGRESS,
    startAt: subDays(now, 1),
    endAt: addDays(now, 1),
    availableUntil: addDays(now, 30),
    challengesEnabled: true,
    challengePrize: 'Espumante para o pódio',
  });
  const eventId = event.id;

  const [c1, c2, c3, removed] = await Promise.all([
    insertFakeChallenge({ eventId }),
    insertFakeChallenge({ eventId }),
    insertFakeChallenge({ eventId }),
    insertFakeChallenge({ eventId, deletedAt: now }),
  ]);

  const ana = await insertFakeEventGuest({ eventId, name: 'Ana Souza', phone: '11900000001' });
  const bruno = await insertFakeEventGuest({ eventId, name: 'Bruno', phone: '11900000002' });
  const carla = await insertFakeEventGuest({
    eventId,
    name: 'Carla Melo',
    phone: '11900000003',
    disqualifiedAt: now,
  });

  const photo = (guestId: string, challengeId: string, minutesAgo: number, extra = {}) =>
    insertFakeMemory({ eventId, guestId, challengeId, createdAt: subMinutes(now, minutesAgo), ...extra });

  const anaC1 = await photo(ana.id, c1.id, 50);
  await photo(ana.id, c1.id, 45);
  const anaC2 = await photo(ana.id, c2.id, 40);

  await photo(bruno.id, c1.id, 30);
  await photo(bruno.id, c2.id, 20, { hidden: true });
  await photo(bruno.id, c3.id, 10, { deletedAt: now });
  await photo(bruno.id, removed.id, 5);

  await photo(carla.id, c1.id, 60);
  await photo(carla.id, c2.id, 59);
  await photo(carla.id, c3.id, 58);

  await insertFakeMemory({ eventId, challengeId: c3.id });

  const tokenFor = async (guestId?: string) =>
    (await getAuthenticatedEvent(eventId, owner.userId, guestId)).accessToken;

  return { owner, eventId, ana, bruno, carla, anaC1, anaC2, tokenFor };
}

describe('GetGuestChallengeRankingController (e2e)', () => {
  describe('GET /v1/challenge/ranking', () => {
    it('should answer 401 without the event token', async () => {
      await request().get('/v1/challenge/ranking').expect(HttpStatus.UNAUTHORIZED);
    });

    it('should count one point per visible photo of an active challenge and leave the disqualified out', async () => {
      const { bruno, tokenFor } = await setupRanking();

      const result = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor(bruno.id))
        .expect(HttpStatus.OK);

      expect(result.body.data).toEqual({
        enabled: true,
        state: 'active',
        prize: 'Espumante para o pódio',
        top: [
          { position: 1, name: 'Ana S.', points: 2 },
          { position: 2, name: 'Bruno', points: 1 },
        ],
        me: { position: 2, points: 1, name: 'Bruno', pointsToPodium: null },
      });
      expect(JSON.stringify(result.body)).not.toMatch(/phone|guestId|11900000/);
    });

    it('should drop the point when the organizer hides the photo and give it back when shown again', async () => {
      const { owner, ana, anaC2, tokenFor } = await setupRanking();
      const guestToken = await tokenFor(ana.id);

      await request()
        .put(`/v1/memory/${anaC2.id}`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .field('hidden', 'true')
        .expect(HttpStatus.OK);

      const stored = await prisma.memoryModel.findUnique({ where: { id: anaC2.id } });
      expect(stored.hidden).toBe(true);
      expect(stored.challengeId).toBe(anaC2.challengeId);

      const hidden = await request().get('/v1/challenge/ranking').set('event-token', guestToken);
      expect(hidden.body.data.top).toEqual([
        { position: 1, name: 'Ana S.', points: 1 },
        { position: 2, name: 'Bruno', points: 1 },
      ]);
      expect(hidden.body.data.me).toEqual({ position: 1, points: 1, name: 'Ana S.', pointsToPodium: null });

      await request()
        .put(`/v1/memory/${anaC2.id}`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .field('hidden', 'false')
        .expect(HttpStatus.OK);

      const shown = await request().get('/v1/challenge/ranking').set('event-token', guestToken);
      expect(shown.body.data.top[0]).toEqual({ position: 1, name: 'Ana S.', points: 2 });
    });

    it('should tell a guest outside a full podium how many points are missing', async () => {
      const { eventId, ana, bruno, tokenFor } = await setupRanking();
      const [c4, c5] = await Promise.all([insertFakeChallenge({ eventId }), insertFakeChallenge({ eventId })]);
      const diego = await insertFakeEventGuest({ eventId, name: 'Diego Lima', phone: '11900000004' });
      const elisa = await insertFakeEventGuest({ eventId, name: 'Elisa Rocha', phone: '11900000005' });

      await insertFakeMemory({ eventId, guestId: diego.id, challengeId: c4.id });
      await insertFakeMemory({ eventId, guestId: diego.id, challengeId: c5.id });
      await insertFakeMemory({ eventId, guestId: elisa.id, challengeId: c4.id });

      const outside = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor(elisa.id))
        .expect(HttpStatus.OK);

      expect(outside.body.data.top.map((entry: { name: string }) => entry.name)).toEqual([
        'Ana S.',
        'Diego L.',
        'Bruno',
        'Elisa R.',
      ]);
      expect(outside.body.data.me).toEqual({ position: 4, points: 1, name: 'Elisa R.', pointsToPodium: 1 });

      const onPodium = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor(ana.id));
      expect(onPodium.body.data.me).toEqual({ position: 1, points: 2, name: 'Ana S.', pointsToPodium: null });

      const third = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor(bruno.id));
      expect(third.body.data.me.pointsToPodium).toBeNull();
    });

    it('should return no self entry for an anonymous or disqualified guest', async () => {
      const { carla, tokenFor } = await setupRanking();

      const anonymous = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor());
      expect(anonymous.body.data.me).toBeNull();

      const disqualified = await request()
        .get('/v1/challenge/ranking')
        .set('event-token', await tokenFor(carla.id));
      expect(disqualified.body.data.me).toBeNull();
    });
  });

  describe('GET /v1/event/:eventId/challenge-ranking', () => {
    it('should give the organizer every participant, the disqualified points and the podium phones', async () => {
      const { owner, eventId } = await setupRanking();

      const result = await request()
        .get(`/v1/event/${eventId}/challenge-ranking`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.OK);

      expect(result.body.data.participants).toEqual([
        expect.objectContaining({ name: 'Ana Souza', points: 2, position: 1, phone: '11900000001' }),
        expect.objectContaining({ name: 'Bruno', points: 1, position: 2, phone: '11900000002' }),
        expect.objectContaining({
          name: 'Carla Melo',
          points: 3,
          position: null,
          phone: null,
          disqualified: true,
        }),
      ]);
    });

    it('should answer 404 to an organizer of another event', async () => {
      const { eventId } = await setupRanking();
      const stranger = await getAuthenticatedUser(uuid());

      await request()
        .get(`/v1/event/${eventId}/challenge-ranking`)
        .set('authorization', `Bearer ${stranger.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
