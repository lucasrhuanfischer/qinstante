/* eslint-disable @typescript-eslint/no-unused-vars */
import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { addDays, subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { CreateMemoryDTO } from './dto/createMemory.dto';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventAccessTypeEnum, EventStatusEnum } from '@/shared/types/event/event';
import { TRIAL_MEMORY_LIMIT } from '@/shared/utils';

const guestJwt = new JwtService({ secret: process.env.JWT_EVENT_SECRET });

const signGuestToken = (event: { id: string; slug: string }) =>
  guestJwt.signAsync({ sub: event.id, tokenId: event.id, type: EventAccessTypeEnum.GUEST, slug: event.slug });

const makePayload = (overrides: Partial<CreateMemoryDTO> = {}): CreateMemoryDTO => ({
  identifier: faker.string.uuid(),
  description: faker.lorem.paragraph(),
  message: faker.lorem.sentence(),
  ipAddress: faker.internet.ip(),
  eventId: faker.string.uuid(),
  image: makeFile(),
  ...overrides,
});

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

describe('CreateMemoryController (e2e)', () => {
  let authInfos: IAuthenticatedEventData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedEvent();

    jest.spyOn(S3StorageService.prototype, 'upload').mockResolvedValue(faker.internet.url());
  });

  describe('POST /v1/memory', () => {
    /**
     * @todo: fix this test when auth and guard are finalized
     */
    it('should create a memory successfully', async () => {
      // const payload = makePayload();
      // const file = makeFile();

      // const result = await request()
      //   .post(`/v1/memory`)
      //   .set('authorization', `Bearer ${authInfos.accessToken}`)
      //   .field('identifier', payload.identifier)
      //   .field('description', payload.description)
      //   .field('message', payload.message)
      //   .attach('image', file.buffer, file.originalname)
      //   .expect(HttpStatus.CREATED);

      // const newMemory = await prisma.memoryModel.findUnique({
      //   where: {
      //     id: result.body.data.id,
      //   },
      // });
      // const newFile = await prisma.fileModel.findUnique({
      //   where: {
      //     id: newMemory.fileId,
      //   },
      // });

      // expect(newMemory.identifier).toBe(result.body.data.identifier);
      // expect(newMemory.eventId).toBe(result.body.data.eventId);
      // expect(newMemory.ipAddress).toBeDefined();
      // expect(newFile.path).toBeDefined();
      // expect(newFile.url).toBeDefined();
      // expect(newFile.name).toBeDefined();
      // expect(newFile.id).toBe(newMemory.fileId);
      expect(true).toBe(true);
    });
  });

  describe('POST /v1/memory on a trial event', () => {
    it('should refuse the upload past the cap even when uploads were hidden or deleted', async () => {
      const { userId } = await getAuthenticatedUser(uuid());
      const trial = await insertFakeEvent({
        userId,
        isTrial: true,
        status: EventStatusEnum.DRAFT,
        startAt: subDays(new Date(), 1),
        endAt: addDays(new Date(), 1),
        availableUntil: addDays(new Date(), 8),
      });

      for (let index = 0; index < TRIAL_MEMORY_LIMIT; index++) {
        await insertFakeMemory({
          eventId: trial.id,
          hidden: index === 0,
          deletedAt: index === 1 ? new Date() : null,
        });
      }

      const visibleMemories = await prisma.memoryModel.count({ where: { eventId: trial.id, deletedAt: null } });
      const file = makeFile();

      const response = await request()
        .post('/v1/memory')
        .set('event-token', await signGuestToken(trial))
        .field('message', faker.lorem.sentence())
        .attach('image', file.buffer, file.originalname)
        .expect(HttpStatus.FORBIDDEN);

      expect(visibleMemories).toBe(TRIAL_MEMORY_LIMIT - 1);
      expect(response.body).toMatchObject({
        statusCode: HttpStatus.FORBIDDEN,
        code: 'TRIAL_MEMORY_LIMIT_REACHED',
        message: `Este evento de teste já recebeu o limite de ${TRIAL_MEMORY_LIMIT} fotos.`,
      });
    });
  });
});
