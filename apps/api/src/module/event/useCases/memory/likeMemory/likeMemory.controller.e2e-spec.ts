import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('LikeMemoryController and UnlikeMemoryController (e2e)', () => {
  let owner: IAuthenticatedUserData;
  let eventId: string;
  let anonymousToken: string;
  let anaId: string;
  let anaToken: string;

  const createLikesEvent = async (likesEnabled = true) => {
    const { eventId: id, accessToken } = await getAuthenticatedEvent(uuid(), owner.userId);
    await prisma.eventModel.update({ where: { id }, data: { likesEnabled } });

    return { eventId: id, anonymousToken: accessToken };
  };

  const identifiedToken = async (targetEventId: string) => {
    const guest = await insertFakeEventGuest({ eventId: targetEventId });
    const { accessToken } = await getAuthenticatedEvent(targetEventId, owner.userId, guest.id);

    return { guestId: guest.id, token: accessToken };
  };

  const like = (memoryId: string, token: string) =>
    request().put(`/v1/memory/${memoryId}/like`).set('event-token', token);

  const unlike = (memoryId: string, token: string) =>
    request().delete(`/v1/memory/${memoryId}/like`).set('event-token', token);

  const storedLikes = async (memoryId: string) => {
    const memory = await prisma.memoryModel.findUnique({ where: { id: memoryId } });
    const rows = await prisma.memoryLikeModel.count({ where: { memoryId } });

    return { likeCount: memory.likeCount, rows };
  };

  beforeAll(async () => {
    owner = await getAuthenticatedUser(uuid());
    ({ eventId, anonymousToken } = await createLikesEvent());
    ({ guestId: anaId, token: anaToken } = await identifiedToken(eventId));
  });

  describe('PUT /v1/memory/:id/like', () => {
    it('should like the photo, count it once and return the stored number', async () => {
      const memory = await insertFakeMemory({ eventId });

      const first = await like(memory.id, anaToken).expect(HttpStatus.OK);
      expect(first.body.data).toEqual({ id: memory.id, likeCount: 1, likedByMe: true });

      const second = await like(memory.id, anaToken).expect(HttpStatus.OK);
      expect(second.body.data).toEqual({ id: memory.id, likeCount: 1, likedByMe: true });

      expect(await storedLikes(memory.id)).toEqual({ likeCount: 1, rows: 1 });
    });

    it('should keep one like when the same guest likes twice at the same time', async () => {
      const memory = await insertFakeMemory({ eventId });

      await Promise.all([like(memory.id, anaToken), like(memory.id, anaToken)]);

      expect(await storedLikes(memory.id)).toEqual({ likeCount: 1, rows: 1 });
    });

    it('should count every guest when five guests like at the same time', async () => {
      const memory = await insertFakeMemory({ eventId });
      const tokens = await Promise.all(Array.from({ length: 5 }, () => identifiedToken(eventId)));

      const responses = await Promise.all(tokens.map(({ token }) => like(memory.id, token)));

      responses.forEach((response) => expect(response.status).toBe(HttpStatus.OK));
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 5, rows: 5 });
    });

    it('should answer 400 to an anonymous guest', async () => {
      const memory = await insertFakeMemory({ eventId });

      const result = await like(memory.id, anonymousToken).expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('Identifique-se para curtir as fotos');
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 0, rows: 0 });
    });

    it('should answer 400 when the guest likes their own photo', async () => {
      const memory = await insertFakeMemory({ eventId, guestId: anaId });

      const result = await like(memory.id, anaToken).expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('Você não pode curtir a sua própria foto');
    });

    it('should let the guest like an anonymous photo', async () => {
      const memory = await insertFakeMemory({ eventId });

      await like(memory.id, anaToken).expect(HttpStatus.OK);
    });

    it('should answer 404 to the guest of another event', async () => {
      const memory = await insertFakeMemory({ eventId });
      const other = await createLikesEvent();
      const { token } = await identifiedToken(other.eventId);

      const result = await like(memory.id, token).expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Foto não encontrada');
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 0, rows: 0 });
    });

    it('should answer 404 for a hidden photo', async () => {
      const memory = await insertFakeMemory({ eventId, hidden: true });

      await like(memory.id, anaToken).expect(HttpStatus.NOT_FOUND);
    });

    it('should answer 401 without a token', async () => {
      const memory = await insertFakeMemory({ eventId });

      await request().put(`/v1/memory/${memory.id}/like`).expect(HttpStatus.UNAUTHORIZED);
    });

    it('should answer 401 to the organizer token', async () => {
      const memory = await insertFakeMemory({ eventId });

      await request()
        .put(`/v1/memory/${memory.id}/like`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.UNAUTHORIZED);

      await like(memory.id, owner.accessToken).expect(HttpStatus.UNAUTHORIZED);
    });

    it('should answer 400 when likes are disabled in the event', async () => {
      const disabled = await createLikesEvent(false);
      const { token } = await identifiedToken(disabled.eventId);
      const memory = await insertFakeMemory({ eventId: disabled.eventId });

      const result = await like(memory.id, token).expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('As curtidas estão desativadas neste evento');
    });

    it('should let the guest like after the event end while the access is still available', async () => {
      const ended = await createLikesEvent();
      await prisma.eventModel.update({ where: { id: ended.eventId }, data: { endAt: subDays(new Date(), 1) } });
      const { token } = await identifiedToken(ended.eventId);
      const memory = await insertFakeMemory({ eventId: ended.eventId });

      await like(memory.id, token).expect(HttpStatus.OK);
    });

    it('should answer 401 after the event access is no longer available', async () => {
      const expired = await createLikesEvent();
      await prisma.eventModel.update({
        where: { id: expired.eventId },
        data: { endAt: subDays(new Date(), 3), availableUntil: subDays(new Date(), 1) },
      });
      const { token } = await identifiedToken(expired.eventId);
      const memory = await insertFakeMemory({ eventId: expired.eventId });

      await like(memory.id, token).expect(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('DELETE /v1/memory/:id/like', () => {
    it('should remove the like, decrement once and allow liking again', async () => {
      const memory = await insertFakeMemory({ eventId });
      await like(memory.id, anaToken).expect(HttpStatus.OK);

      const first = await unlike(memory.id, anaToken).expect(HttpStatus.OK);
      expect(first.body.data).toEqual({ id: memory.id, likeCount: 0, likedByMe: false });

      const second = await unlike(memory.id, anaToken).expect(HttpStatus.OK);
      expect(second.body.data).toEqual({ id: memory.id, likeCount: 0, likedByMe: false });
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 0, rows: 0 });

      await like(memory.id, anaToken).expect(HttpStatus.OK);
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 1, rows: 1 });
    });

    it('should answer 400 to an anonymous guest', async () => {
      const memory = await insertFakeMemory({ eventId });

      await unlike(memory.id, anonymousToken).expect(HttpStatus.BAD_REQUEST);
    });

    it('should answer 404 to the guest of another event', async () => {
      const memory = await insertFakeMemory({ eventId });
      await like(memory.id, anaToken).expect(HttpStatus.OK);
      const other = await createLikesEvent();
      const { token } = await identifiedToken(other.eventId);

      await unlike(memory.id, token).expect(HttpStatus.NOT_FOUND);
      expect(await storedLikes(memory.id)).toEqual({ likeCount: 1, rows: 1 });
    });

    it('should answer 400 when likes are disabled in the event', async () => {
      const disabled = await createLikesEvent(false);
      const { token } = await identifiedToken(disabled.eventId);
      const memory = await insertFakeMemory({ eventId: disabled.eventId });

      const result = await unlike(memory.id, token).expect(HttpStatus.BAD_REQUEST);

      expect(result.body.message).toBe('As curtidas estão desativadas neste evento');
    });
  });
});
