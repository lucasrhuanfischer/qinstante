/* eslint-disable @typescript-eslint/no-unused-vars */
import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { HttpStatus } from '@nestjs/common';
import { addDays } from 'date-fns';

import { CreateEventDTO } from './dto/createEvent.dto';

import { DEFAULT_CHALLENGES } from '@/module/event/domain/challenge/challenge.consts';
import * as paymentGatewayFactory from '@/shared/infra/paymentGateway/factories/paymentGateway';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventTypeEnum } from '@/shared/types/event/event';

const makePayload = (overrides: Partial<CreateEventDTO> = {}): CreateEventDTO => {
  const startDate = faker.date.past();
  const endDate = addDays(startDate, 3);

  return {
    name: faker.lorem.words(3),
    description: faker.lorem.paragraph(),
    slug: faker.lorem.slug(),
    startAt: startDate,
    endAt: endDate,
    userId: faker.string.uuid(),
    ...overrides,
  };
};

const makeFile = (overrides?: File) => {
  return {
    fieldname: 'file',
    originalname: 'test.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    buffer: Buffer.from('test'),
    size: 100,
    ...overrides,
  };
};

describe('CreateEventController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();

    jest.spyOn(S3StorageService.prototype, 'upload').mockResolvedValue(faker.internet.url());
    jest.spyOn(S3StorageService.prototype, 'delete').mockResolvedValue(undefined);

    jest.spyOn(paymentGatewayFactory, 'makePaymentGatewayByType').mockReturnValue({
      createPaymentLink: jest.fn().mockResolvedValue({
        integratorId: faker.string.uuid(),
        paymentUrl: faker.internet.url(),
      }),
      getPaymentLinkStatus: jest.fn(),
    });
  });

  describe('POST /v1/event', () => {
    it('should reject an organizer who did not accept the terms', async () => {
      const payload = makePayload();

      await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should create a event successfully', async () => {
      const payload = makePayload();
      const file = makeFile();

      const result = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('description', payload.description)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .attach('image', file.buffer, file.originalname)
        .expect(HttpStatus.CREATED);

      expect(result.status).toBe(HttpStatus.CREATED);

      const newEvent = await prisma.eventModel.findUnique({
        where: {
          id: result.body.data.id,
        },
        include: {
          config: true,
          accesses: true,
        },
      });

      const newFile = await prisma.fileModel.findUnique({
        where: {
          id: newEvent.fileId,
        },
      });

      const eventConfig = await prisma.eventConfigModel.findFirst({
        where: {
          eventId: newEvent.id,
        },
      });

      const eventAccesses = await prisma.eventAccessModel.findMany({
        where: {
          eventId: newEvent.id,
        },
      });

      expect(newEvent.name).toBe(result.body.data.name);
      expect(newEvent.termsVersion).toBe('2026-12-31');
      expect(newEvent.termsAcceptedAt).toBeInstanceOf(Date);
      expect(newEvent.description).toBe(result.body.data.description);
      expect(newEvent.startAt.toISOString()).toBe(result.body.data.startAt);
      expect(newEvent.endAt.toISOString()).toBe(result.body.data.endAt);
      expect(eventConfig).toBeDefined();
      expect(eventAccesses).toBeDefined();
      expect(newFile.path).toBeDefined();
      expect(newFile.url).toBeDefined();
      expect(newFile.name).toBeDefined();
      expect(newFile.id).toBe(newEvent.fileId);
    });

    it('should turn challenges on and seed the ten default challenges in a new event', async () => {
      const payload = makePayload();

      const result = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .expect(HttpStatus.CREATED);

      expect(result.body.data.challengesEnabled).toBe(true);
      expect(result.body.data.challengePrize).toBeNull();

      const challenges = await prisma.challengeModel.findMany({
        where: { eventId: result.body.data.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(challenges.map((challenge) => challenge.title)).toEqual(DEFAULT_CHALLENGES[EventTypeEnum.OTHER]);
    });

    it('should save the event type and seed its own challenges', async () => {
      const payload = makePayload();

      const result = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .field('type', EventTypeEnum.BIRTHDAY)
        .expect(HttpStatus.CREATED);

      expect(result.body.data.type).toBe(EventTypeEnum.BIRTHDAY);

      const stored = await prisma.eventModel.findUnique({
        where: { id: result.body.data.id },
        include: { challenges: { orderBy: { createdAt: 'asc' } } },
      });
      expect(stored.type).toBe(EventTypeEnum.BIRTHDAY);
      expect(stored.challenges.map((challenge) => challenge.title)).toEqual(
        DEFAULT_CHALLENGES[EventTypeEnum.BIRTHDAY],
      );
    });

    it('should return 400 for an unknown event type', async () => {
      const payload = makePayload();

      await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .field('type', 'festival')
        .expect(HttpStatus.BAD_REQUEST);
    });

    it('should create an event without challenges when the organizer turns them off', async () => {
      const payload = makePayload();

      const result = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .field('challengesEnabled', 'false')
        .expect(HttpStatus.CREATED);

      const stored = await prisma.eventModel.findUnique({ where: { id: result.body.data.id } });
      expect(stored.challengesEnabled).toBe(false);
      expect(await prisma.challengeModel.count({ where: { eventId: stored.id } })).toBe(0);
    });

    it('should save the prize sent in the multipart form', async () => {
      const payload = makePayload();

      const result = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .field('challengePrize', ' Jantar para dois ')
        .expect(HttpStatus.CREATED);

      expect(result.body.data.challengePrize).toBe('Jantar para dois');

      const stored = await prisma.eventModel.findUnique({ where: { id: result.body.data.id } });
      expect(stored.challengePrize).toBe('Jantar para dois');
    });

    it('should return 400 when the prize is longer than 280 characters', async () => {
      const payload = makePayload();

      const response = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', payload.name)
        .field('startAt', payload.startAt.toISOString())
        .field('endAt', payload.endAt.toISOString())
        .field('slug', payload.slug)
        .field('termsVersion', '2026-12-31')
        .field('challengePrize', 'a'.repeat(281))
        .expect(HttpStatus.BAD_REQUEST);

      expect(JSON.stringify(response.body.message)).toContain('O prêmio pode ter no máximo 280 caracteres.');
    });

    it('should return 400 when invalid data is provided', async () => {
      const response = await request()
        .post(`/v1/event`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          startAt: faker.date.past(),
          endAt: faker.date.past(),
        })
        .expect(HttpStatus.BAD_REQUEST);
      expect(response.body).toMatchObject({
        statusCode: 400,
        message: expect.arrayContaining([
          'nome informado deve ser um texto válido',
          'link de acesso informado deve ser um texto válido',
        ]),
      });
    });
  });
});
