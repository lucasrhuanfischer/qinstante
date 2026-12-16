import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import { request } from '@/shared/test/utils';

const lookup = (accessToken: string, body: Record<string, unknown>) =>
  request().post('/v1/event-guest/lookup').set('event-token', accessToken).send(body);

describe('LookupEventGuestController (e2e)', () => {
  let guestInfos: IAuthenticatedEventData;

  beforeAll(async () => {
    guestInfos = await getAuthenticatedEvent(uuid());
  });

  describe('POST /v1/event-guest/lookup', () => {
    it('should return 401 without the event token', async () => {
      await request()
        .post('/v1/event-guest/lookup')
        .send({ phone: '11900000101' })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return only the public name of a phone already in the event', async () => {
      await insertFakeEventGuest({
        eventId: guestInfos.eventId,
        name: 'Ana Maria Souza',
        phone: '11900000101',
      });

      const result = await lookup(guestInfos.accessToken, { phone: '+55 (11) 90000-0101' }).expect(
        HttpStatus.OK,
      );

      expect(result.body.data).toEqual({ exists: true, name: 'Ana S.' });
      expect(JSON.stringify(result.body)).not.toContain('Maria');
    });

    it('should not find a phone registered in another event', async () => {
      await insertFakeEventGuest({ name: 'Bia Lopes', phone: '11900000102' });

      const result = await lookup(guestInfos.accessToken, { phone: '11900000102' }).expect(HttpStatus.OK);

      expect(result.body.data).toEqual({ exists: false, name: null });
    });

    it('should return 400 for an invalid phone', async () => {
      const result = await lookup(guestInfos.accessToken, { phone: '98888-777' }).expect(
        HttpStatus.BAD_REQUEST,
      );

      expect(JSON.stringify(result.body.message)).toContain(
        'Informe um telefone com DDD, como (11) 98888-7777.',
      );
    });

    it('should look up the phone after the event end while the access is still available', async () => {
      const ended = await getAuthenticatedEvent(uuid());

      await prisma.eventModel.update({ where: { id: ended.eventId }, data: { endAt: subDays(new Date(), 1) } });

      await lookup(ended.accessToken, { phone: '11900000103' }).expect(HttpStatus.OK);
    });
  });
});
