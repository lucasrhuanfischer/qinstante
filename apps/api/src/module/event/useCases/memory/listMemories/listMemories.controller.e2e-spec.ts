import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { addMinutes } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { insertFakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { insertFakeMemoryLike } from '@/module/event/repositories/tests/entities/fakeMemoryLike';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('ListMemoriesController (e2e)', () => {
  let ownerInfos: IAuthenticatedUserData;
  let otherUserInfos: IAuthenticatedUserData;
  let guestInfos: IAuthenticatedEventData;
  let otherGuestInfos: IAuthenticatedEventData;
  let visibleMemoryId: string;
  let hiddenMemoryId: string;

  beforeAll(async () => {
    ownerInfos = await getAuthenticatedUser();
    otherUserInfos = await getAuthenticatedUser(uuid());
    guestInfos = await getAuthenticatedEvent(uuid(), ownerInfos.userId);
    otherGuestInfos = await getAuthenticatedEvent(uuid(), otherUserInfos.userId);

    visibleMemoryId = (await insertFakeMemory({ eventId: guestInfos.eventId })).id;
    hiddenMemoryId = (await insertFakeMemory({ eventId: guestInfos.eventId, hidden: true })).id;
  });

  const listIds = (body: { data: { id: string }[] }) => body.data.map(({ id }) => id).sort();

  describe('GET /v1/memory', () => {
    it('should return 401 without any token', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId, hidden: true })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(result.body.message).toBe('Autenticação necessária');
    });

    it('should list hidden memories to the owner', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', `Bearer ${ownerInfos.accessToken}`)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual([visibleMemoryId, hiddenMemoryId].sort());
    });

    it('should return 404 to another user', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', `Bearer ${otherUserInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Evento não encontrado');
    });

    it('should list only visible memories to the guest of the event, even asking for hidden ones', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId, hidden: true })
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual([visibleMemoryId]);
    });

    it('should return 404 to the guest of another event', async () => {
      await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('event-token', otherGuestInfos.accessToken)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should not fall back to the event token when the authorization header is invalid', async () => {
      await request()
        .get('/v1/memory')
        .query({ eventId: guestInfos.eventId })
        .set('authorization', 'Bearer invalid')
        .set('event-token', guestInfos.accessToken)
        .expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('GET /v1/memory with the gallery filters', () => {
    let eventId: string;
    let ownerToken: string;
    let anonymousToken: string;
    let anaToken: string;
    let brunoId: string;
    let anaPhotoIds: string[];
    let challengePhotoIds: string[];
    let challengeId: string;

    beforeAll(async () => {
      const owner = await getAuthenticatedUser(uuid());
      ownerToken = owner.accessToken;

      const anonymous = await getAuthenticatedEvent(uuid(), owner.userId);
      eventId = anonymous.eventId;
      anonymousToken = anonymous.accessToken;

      const ana = await insertFakeEventGuest({ eventId });
      const bruno = await insertFakeEventGuest({ eventId });
      brunoId = bruno.id;
      anaToken = (await getAuthenticatedEvent(eventId, owner.userId, ana.id)).accessToken;

      challengeId = (await insertFakeChallenge({ eventId })).id;

      const anaPlain = await insertFakeMemory({ eventId, guestId: ana.id });
      const anaChallenge = await insertFakeMemory({ eventId, guestId: ana.id, challengeId });
      await insertFakeMemory({ eventId, guestId: ana.id, challengeId, hidden: true });
      const brunoChallenge = await insertFakeMemory({ eventId, guestId: bruno.id, challengeId });
      await insertFakeMemory({ eventId, guestId: bruno.id });
      await insertFakeMemory({ eventId });

      anaPhotoIds = [anaPlain.id, anaChallenge.id].sort();
      challengePhotoIds = [anaChallenge.id, brunoChallenge.id].sort();
    });

    it('should list only the photos of the guest in the token, ignoring a guestId in the query', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId, mine: true, guestId: brunoId })
        .set('event-token', anaToken)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual(anaPhotoIds);
      expect(result.body.meta.total).toBe(2);
    });

    it('should ignore a guestId in the query when the own photos filter is off', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId, guestId: brunoId })
        .set('event-token', anaToken)
        .expect(HttpStatus.OK);

      expect(result.body.meta.total).toBe(5);
    });

    it('should list only visible challenge photos with a matching total and expose the challenge id', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId, fromChallenge: true })
        .set('event-token', anonymousToken)
        .expect(HttpStatus.OK);

      expect(listIds(result.body)).toEqual(challengePhotoIds);
      expect(result.body.meta.total).toBe(2);
      expect(result.body.data.map((memory: { challengeId: string }) => memory.challengeId)).toEqual([
        challengeId,
        challengeId,
      ]);
      expect(JSON.stringify(result.body)).not.toContain('guestId');
    });

    it('should return a null challenge id for a regular photo', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId })
        .set('event-token', anonymousToken)
        .expect(HttpStatus.OK);

      const regular = result.body.data.filter((memory: { challengeId: string | null }) => !memory.challengeId);
      expect(regular).toHaveLength(3);
      regular.forEach((memory: { challengeId: string | null }) => expect(memory.challengeId).toBeNull());
    });

    it('should combine both filters for the guest', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId, mine: true, fromChallenge: true })
        .set('event-token', anaToken)
        .expect(HttpStatus.OK);

      expect(result.body.meta.total).toBe(1);
    });

    it('should answer 400 to an anonymous guest who asks for their own photos', async () => {
      const result = await request()
        .get('/v1/memory')
        .query({ eventId, mine: true })
        .set('event-token', anonymousToken)
        .expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('Identifique-se para ver as suas fotos');
    });

    it('should ignore the own photos filter for the organizer and apply the challenge filter', async () => {
      const all = await request()
        .get('/v1/memory')
        .query({ eventId, mine: true })
        .set('authorization', `Bearer ${ownerToken}`)
        .expect(HttpStatus.OK);

      expect(all.body.meta.total).toBe(6);

      const challenges = await request()
        .get('/v1/memory')
        .query({ eventId, fromChallenge: true })
        .set('authorization', `Bearer ${ownerToken}`)
        .expect(HttpStatus.OK);

      expect(challenges.body.meta.total).toBe(3);
    });
  });
  describe('GET /v1/memory with likes', () => {
    let eventId: string;
    let ownerToken: string;
    let anonymousToken: string;
    let anaToken: string;
    let anaPhotoId: string;
    let mostLikedId: string;
    let tieNewerId: string;
    let tieOlderId: string;
    let noLikesId: string;

    type LikedMemory = { id: string; likeCount: number; likedByMe: boolean; isMine: boolean };

    beforeAll(async () => {
      const owner = await getAuthenticatedUser(uuid());
      ownerToken = owner.accessToken;

      const anonymous = await getAuthenticatedEvent(uuid(), owner.userId);
      eventId = anonymous.eventId;
      anonymousToken = anonymous.accessToken;
      await prisma.eventModel.update({ where: { id: eventId }, data: { likesEnabled: true } });

      const ana = await insertFakeEventGuest({ eventId });
      const bruno = await insertFakeEventGuest({ eventId });
      anaToken = (await getAuthenticatedEvent(eventId, owner.userId, ana.id)).accessToken;

      const base = new Date();
      noLikesId = (await insertFakeMemory({ eventId, likeCount: 0, createdAt: addMinutes(base, 30) })).id;
      tieOlderId = (await insertFakeMemory({ eventId, likeCount: 2, createdAt: base, guestId: bruno.id })).id;
      tieNewerId = (await insertFakeMemory({ eventId, likeCount: 2, createdAt: addMinutes(base, 10) })).id;
      anaPhotoId = (await insertFakeMemory({ eventId, likeCount: 1, guestId: ana.id, createdAt: base })).id;
      mostLikedId = (await insertFakeMemory({ eventId, likeCount: 5, createdAt: base })).id;
      await insertFakeMemory({ eventId, likeCount: 99, hidden: true });

      await insertFakeMemoryLike({ memoryId: tieOlderId, guestId: ana.id });
    });

    const listMostLiked = (headers: Record<string, string>) =>
      request()
        .get('/v1/memory')
        .query({ eventId, orderBy: 'likeCount', order: 'desc', hidden: false, page: 1, limit: 10 })
        .set(headers)
        .expect(HttpStatus.OK);

    it('should order by likes and break ties by the most recent photo, without hidden ones', async () => {
      const result = await listMostLiked({ 'event-token': anonymousToken });

      expect(result.body.data.map(({ id }: LikedMemory) => id)).toEqual([
        mostLikedId,
        tieNewerId,
        tieOlderId,
        anaPhotoId,
        noLikesId,
      ]);
      expect(result.body.data.map(({ likeCount }: LikedMemory) => likeCount)).toEqual([5, 2, 2, 1, 0]);
    });

    it('should keep the same order across pages', async () => {
      const pages = await Promise.all(
        [1, 2, 3].map((page) =>
          request()
            .get('/v1/memory')
            .query({ eventId, orderBy: 'likeCount', page, limit: 2 })
            .set('event-token', anonymousToken)
            .expect(HttpStatus.OK),
        ),
      );

      expect(pages.flatMap((page) => page.body.data.map(({ id }: LikedMemory) => id))).toEqual([
        mostLikedId,
        tieNewerId,
        tieOlderId,
        anaPhotoId,
        noLikesId,
      ]);
    });

    it('should flag the photos liked and sent by the identified guest', async () => {
      const result = await listMostLiked({ 'event-token': anaToken });
      const byId = new Map<string, LikedMemory>(
        result.body.data.map((memory: LikedMemory) => [memory.id, memory]),
      );

      expect(byId.get(tieOlderId)).toMatchObject({ likedByMe: true, isMine: false });
      expect(byId.get(anaPhotoId)).toMatchObject({ likedByMe: false, isMine: true });
      expect(byId.get(mostLikedId)).toMatchObject({ likedByMe: false, isMine: false });
      expect(JSON.stringify(result.body)).not.toContain('guestId');
    });

    it('should return the viewer flags as false to an anonymous guest and to the organizer', async () => {
      const anonymous = await listMostLiked({ 'event-token': anonymousToken });
      const organizer = await listMostLiked({ authorization: `Bearer ${ownerToken}` });

      [...anonymous.body.data, ...organizer.body.data].forEach((memory: LikedMemory) => {
        expect(memory.likedByMe).toBe(false);
        expect(memory.isMine).toBe(false);
      });
    });
  });
});
