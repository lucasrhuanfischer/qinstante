import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import { request } from '@/shared/test/utils';
import { ITokenPayloadEvent } from '@/shared/types/user';

const jwtService = new JwtService({ secret: process.env.JWT_EVENT_SECRET });

const decode = (token: string) => jwtService.decode<ITokenPayloadEvent>(token);

const identify = (accessToken: string, body: Record<string, unknown>) =>
  request().post('/v1/event-guest/identify').set('event-token', accessToken).send(body);

describe('IdentifyEventGuestController (e2e)', () => {
  let guestInfos: IAuthenticatedEventData;

  beforeAll(async () => {
    guestInfos = await getAuthenticatedEvent(uuid());

    jest.spyOn(S3StorageService.prototype, 'upload').mockResolvedValue(faker.internet.url());
  });

  describe('POST /v1/event-guest/identify', () => {
    it('should return 401 without the event token', async () => {
      await request()
        .post('/v1/event-guest/identify')
        .send({ name: 'Ana Souza', phone: '11900000001', acceptedTerms: true })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should register a guest, store only the phone digits and never return the phone', async () => {
      const result = await identify(guestInfos.accessToken, {
        name: '  Ana   Souza ',
        phone: '(11) 90000-0001',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      expect(result.body.data).toEqual(
        expect.objectContaining({ eventId: guestInfos.eventId, name: 'Ana Souza' }),
      );
      expect(JSON.stringify(result.body)).not.toContain('90000');
      expect(result.body.meta.returning).toBe(false);

      const guest = await prisma.eventGuestModel.findUnique({ where: { id: result.body.data.id } });
      expect(guest.phone).toBe('11900000001');
      expect(guest.consentedAt).toBeInstanceOf(Date);

      const payload = decode(result.body.meta.token.accessToken);
      expect(payload.guestId).toBe(guest.id);
      expect(payload.sub).toBe(guestInfos.eventId);
      expect(payload.tokenId).toBe(decode(guestInfos.accessToken).tokenId);
    });

    it('should return the same guest on reentry with another mask and accents', async () => {
      const first = await identify(guestInfos.accessToken, {
        name: 'José da Silva',
        phone: '11900000002',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      const second = await identify(guestInfos.accessToken, {
        name: 'jose  DA silva',
        phone: '+55 (11) 90000-0002',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      expect(second.body.meta.returning).toBe(true);
      expect(second.body.data.id).toBe(first.body.data.id);
      expect(decode(second.body.meta.token.accessToken).guestId).toBe(first.body.data.id);
    });

    it.each([
      [
        { name: 'Ana', phone: '11900000003' },
        'Para participar, marque que você concorda com o uso do seu telefone.',
      ],
      [
        { name: 'Ana', phone: '11900000003', acceptedTerms: false },
        'Para participar, marque que você concorda com o uso do seu telefone.',
      ],
      [
        { name: 'Ana', phone: '98888-777', acceptedTerms: true },
        'Informe um telefone com DDD, como (11) 98888-7777.',
      ],
      [{ name: 'Ana', acceptedTerms: true }, 'Informe um telefone com DDD, como (11) 98888-7777.'],
      [
        { name: 'Ana', phone: '(10) 98888-7777', acceptedTerms: true },
        'Informe um telefone com DDD, como (11) 98888-7777.',
      ],
      [{ name: '   ', phone: '11900000003', acceptedTerms: true }, 'Informe seu nome com 2 a 60 letras.'],
    ])('should return 400 for %p', async (body, message) => {
      const result = await identify(guestInfos.accessToken, body).expect(HttpStatus.BAD_REQUEST);

      expect(JSON.stringify(result.body.message)).toContain(message);
    });

    it('should keep counting attempts after a name mismatch and block the sixth one', async () => {
      await identify(guestInfos.accessToken, {
        name: 'Ana Souza',
        phone: '11900000004',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      for (let attempt = 1; attempt <= 5; attempt++) {
        const result = await identify(guestInfos.accessToken, {
          name: 'Maria Lima',
          phone: '11900000004',
          acceptedTerms: true,
        }).expect(HttpStatus.CONFLICT);

        expect(result.body.message).toBe(
          'Este telefone já está participando com outro nome. Confira como você escreveu seu nome.',
        );
        expect(result.body.message).not.toContain('Ana');

        const guest = await prisma.eventGuestModel.findFirst({
          where: { eventId: guestInfos.eventId, phone: '11900000004' },
        });
        expect(guest.reentryAttempts).toBe(attempt);
      }

      const blocked = await identify(guestInfos.accessToken, {
        name: 'Ana Souza',
        phone: '11900000004',
        acceptedTerms: true,
      }).expect(HttpStatus.TOO_MANY_REQUESTS);

      expect(blocked.body.message).toBe(
        'Muitas tentativas com este telefone. Aguarde 15 minutos e tente de novo.',
      );

      await identify(guestInfos.accessToken, {
        name: 'Outra Pessoa',
        phone: '11900000005',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);
    });

    it('should let the guest back in once the 15 minute window is over', async () => {
      await identify(guestInfos.accessToken, {
        name: 'Bia Lopes',
        phone: '11900000006',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      await prisma.eventGuestModel.updateMany({
        where: { eventId: guestInfos.eventId, phone: '11900000006' },
        data: { reentryAttempts: 9, lastReentryAttemptAt: subDays(new Date(), 1) },
      });

      const result = await identify(guestInfos.accessToken, {
        name: 'Bia Lopes',
        phone: '11900000006',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      expect(result.body.meta.returning).toBe(true);

      const guest = await prisma.eventGuestModel.findUnique({ where: { id: result.body.data.id } });
      expect(guest.reentryAttempts).toBe(0);
    });

    it('should create a single guest when the same phone arrives twice at the same time', async () => {
      const body = { name: 'Caio Prado', phone: '11900000007', acceptedTerms: true };

      const results = await Promise.all([
        identify(guestInfos.accessToken, body),
        identify(guestInfos.accessToken, body),
      ]);

      expect(results.map(({ status }) => status)).toEqual([HttpStatus.CREATED, HttpStatus.CREATED]);
      expect(results[0].body.data.id).toBe(results[1].body.data.id);
      expect(
        await prisma.eventGuestModel.count({ where: { eventId: guestInfos.eventId, phone: '11900000007' } }),
      ).toBe(1);
    });

    it('should return 403 after the event end', async () => {
      const ended = await getAuthenticatedEvent(uuid());

      await prisma.eventModel.update({
        where: { id: ended.eventId },
        data: { endAt: subDays(new Date(), 1) },
      });

      await identify(ended.accessToken, {
        name: 'Ana Souza',
        phone: '11900000008',
        acceptedTerms: true,
      }).expect(HttpStatus.FORBIDDEN);
    });

    it('should link the photo sent with the returned token to the guest', async () => {
      const identified = await identify(guestInfos.accessToken, {
        name: 'Dora Reis',
        phone: '11900000009',
        acceptedTerms: true,
      }).expect(HttpStatus.CREATED);

      const memory = await request()
        .post('/v1/memory')
        .set('event-token', identified.body.meta.token.accessToken)
        .attach('image', Buffer.from('test'), { filename: 'test.jpg', contentType: 'image/jpeg' })
        .expect(HttpStatus.CREATED);

      expect(memory.body.data).not.toHaveProperty('guestId');

      const stored = await prisma.memoryModel.findUnique({ where: { id: memory.body.data.id } });
      expect(stored.guestId).toBe(identified.body.data.id);
    });

    it('should keep an anonymous photo without guest', async () => {
      const memory = await request()
        .post('/v1/memory')
        .set('event-token', guestInfos.accessToken)
        .attach('image', Buffer.from('test'), { filename: 'test.jpg', contentType: 'image/jpeg' })
        .expect(HttpStatus.CREATED);

      const stored = await prisma.memoryModel.findUnique({ where: { id: memory.body.data.id } });
      expect(stored.guestId).toBeNull();
    });
  });
});
