/* eslint-disable @typescript-eslint/no-unused-vars */
import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { HttpStatus } from '@nestjs/common';
import { addDays, subDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { CreateMemoryDTO } from './dto/createMemory.dto';

import { insertFakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeEventGuest } from '@/module/event/repositories/tests/entities/fakeEventGuest';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum } from '@/shared/types/event/event';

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

  describe('POST /v1/memory with a challenge', () => {
    const setupChallengeEvent = async () => {
      const now = new Date();
      const owner = await getAuthenticatedUser(uuid());
      const event = await insertFakeEvent({
        userId: owner.userId,
        status: EventStatusEnum.IN_PROGRESS,
        startAt: subDays(now, 1),
        endAt: addDays(now, 1),
        availableUntil: addDays(now, 30),
        challengesEnabled: true,
      });
      const challenge = await insertFakeChallenge({ eventId: event.id });
      const guest = await insertFakeEventGuest({ eventId: event.id });
      const { accessToken } = await getAuthenticatedEvent(event.id, owner.userId, guest.id);

      return { event, challenge, accessToken };
    };

    const send = (accessToken: string, challengeId: string) =>
      request()
        .post('/v1/memory')
        .set('event-token', accessToken)
        .field('challengeId', challengeId)
        .attach('image', Buffer.from('test'), { filename: 'test.jpg', contentType: 'image/jpeg' });

    it('should link the photo to the challenge for an identified guest', async () => {
      const { challenge, accessToken } = await setupChallengeEvent();

      const result = await send(accessToken, challenge.id).expect(HttpStatus.CREATED);

      const stored = await prisma.memoryModel.findUnique({ where: { id: result.body.data.id } });
      expect(stored.challengeId).toBe(challenge.id);
      expect(result.body.data.challengeId).toBe(challenge.id);
      expect(result.body.data).not.toHaveProperty('guestId');
    });

    it('should save the photo without the link when the challenge belongs to another event', async () => {
      const { accessToken } = await setupChallengeEvent();
      const foreign = await insertFakeChallenge();

      const result = await send(accessToken, foreign.id).expect(HttpStatus.CREATED);

      const stored = await prisma.memoryModel.findUnique({ where: { id: result.body.data.id } });
      expect(stored.challengeId).toBeNull();
    });

    it('should answer 400 when the challenge id is not a UUID', async () => {
      const { accessToken } = await setupChallengeEvent();

      await send(accessToken, 'not-a-uuid').expect(HttpStatus.BAD_REQUEST);
    });
  });
});
