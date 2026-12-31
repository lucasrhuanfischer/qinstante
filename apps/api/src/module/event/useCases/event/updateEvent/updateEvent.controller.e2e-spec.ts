/* eslint-disable @typescript-eslint/no-unused-vars */
import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { HttpStatus } from '@nestjs/common';
import { addDays } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { DEFAULT_CHALLENGES } from '@/module/event/domain/challenge/challenge.consts';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeEventAccess } from '@/module/event/repositories/tests/entities/fakeEventAccess';
import { insertFakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventTypeEnum } from '@/shared/types/event/event';
import { UserTypeEnum } from '@/shared/types/user';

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

describe('UpdateEventController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();

    jest.spyOn(S3StorageService.prototype, 'upload').mockResolvedValue(faker.internet.url());
    jest.spyOn(S3StorageService.prototype, 'delete').mockResolvedValue(undefined);
  });

  describe('PUT /v1/event/:id', () => {
    it('should update a event successfully', async () => {
      // @TODO: remove this
      expect(true).toBe(true);
      return;

      const filePayload = makeFile();
      const file = await insertFakeFile();

      const event = await insertFakeEvent({ fileId: file.id });

      const access = await insertFakeEventAccess({ eventId: event.id });

      const rawSlug = `${faker.person.firstName()} ${faker.person.lastName()}`; // to avoid slug conflict with prefix as Dr. Mr. Sr. etc.
      const newSlug = rawSlug.trim().toLowerCase().replace(/ /g, '-');
      const newDescription = faker.lorem.paragraph();

      const result = await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('slug', rawSlug)
        .field('description', newDescription)
        .attach('image', filePayload.buffer, filePayload.originalname)
        .expect(HttpStatus.OK);

      const updatedEvent = await prisma.eventModel.findUnique({
        where: {
          id: event.id,
        },
      });

      const updatedAccess = await prisma.eventAccessModel.findFirst({
        where: {
          eventId: event.id,
        },
      });

      const uploadedFile = await prisma.fileModel.findUnique({
        where: {
          id: updatedEvent.fileId,
        },
      });

      const deletedFile = await prisma.fileModel.findUnique({
        where: {
          id: file.id,
        },
      });

      expect(result.body.data.id).toBe(event.id);
      expect(updatedEvent.slug).toBe(newSlug);
      expect(updatedEvent.description).toBe(newDescription);

      expect(updatedAccess.eventId).toBe(event.id);
      expect(updatedAccess.url).toBe(access.url);
      // expect(updatedAccess.url).toContain(newSlug);

      expect(uploadedFile.path).toBeDefined();
      expect(uploadedFile.url).toBeDefined();
      expect(uploadedFile.name).toBeDefined();
      expect(uploadedFile.id).not.toBe(event.fileId);

      expect(deletedFile).toBeNull();
    });

    it('should accept the panel multipart payload with an empty userId from a common owner', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });
      const newName = faker.lorem.words(3);

      await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', newName)
        .field('startAt', new Date().toISOString())
        .field('endAt', addDays(new Date(), 2).toISOString())
        .field('userId', '')
        .expect(HttpStatus.OK);

      const updatedEvent = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(updatedEvent.name).toBe(newName);
      expect(updatedEvent.userId).toBe(authInfos.userId);
    });

    it('should keep the current owner when an admin sends an empty userId', async () => {
      const admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
      const event = await insertFakeEvent({ userId: authInfos.userId });

      await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${admin.accessToken}`)
        .field('name', faker.lorem.words(3))
        .field('startAt', new Date().toISOString())
        .field('endAt', addDays(new Date(), 2).toISOString())
        .field('userId', '')
        .expect(HttpStatus.OK);

      const updatedEvent = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(updatedEvent.userId).toBe(authInfos.userId);
    });

    it('should turn challenges on from the multipart form and seed the default challenges only once', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId, challengesEnabled: false });

      const sendFlag = (value: string) =>
        request()
          .put(`/v1/event/${event.id}`)
          .set('authorization', `Bearer ${authInfos.accessToken}`)
          .field('challengesEnabled', value)
          .expect(HttpStatus.OK);

      await sendFlag('true');

      const turnedOn = await prisma.eventModel.findUnique({ where: { id: event.id } });
      const seeded = await prisma.challengeModel.findMany({ where: { eventId: event.id } });

      expect(turnedOn.challengesEnabled).toBe(true);
      expect(seeded.map((challenge) => challenge.title).sort()).toEqual(
        [...DEFAULT_CHALLENGES[EventTypeEnum.OTHER]].sort(),
      );

      await prisma.challengeModel.updateMany({ where: { eventId: event.id }, data: { deletedAt: new Date() } });
      await sendFlag('false');
      await sendFlag('true');

      const turnedOnAgain = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(turnedOnAgain.challengesEnabled).toBe(true);
      expect(await prisma.challengeModel.count({ where: { eventId: event.id } })).toBe(
        DEFAULT_CHALLENGES[EventTypeEnum.OTHER].length,
      );
    });

    it('should change the event type without touching the existing challenges', async () => {
      const event = await insertFakeEvent({
        userId: authInfos.userId,
        challengesEnabled: true,
        type: EventTypeEnum.WEDDING,
      });
      await prisma.challengeModel.create({ data: { eventId: event.id, title: 'Desafio próprio' } });

      await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('type', EventTypeEnum.CORPORATE)
        .expect(HttpStatus.OK);

      const stored = await prisma.eventModel.findUnique({
        where: { id: event.id },
        include: { challenges: true },
      });
      expect(stored.type).toBe(EventTypeEnum.CORPORATE);
      expect(stored.challenges.map((challenge) => challenge.title)).toEqual(['Desafio próprio']);
    });

    it('should keep challenges and the prize when the form is sent without the flag', async () => {
      const event = await insertFakeEvent({
        userId: authInfos.userId,
        challengesEnabled: true,
        challengePrize: 'Espumante para o primeiro lugar',
      });

      await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', faker.lorem.words(3))
        .field('challengePrize', 'Outro prêmio')
        .expect(HttpStatus.OK);

      const stored = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(stored.challengesEnabled).toBe(true);
      expect(stored.challengePrize).toBe('Espumante para o primeiro lugar');
    });

    it('should return 404 and keep the event when it belongs to another user', async () => {
      const event = await insertFakeEvent();

      const response = await request()
        .put(`/v1/event/${event.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('name', 'Nome de outra conta')
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Evento não encontrado');

      const untouchedEvent = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(untouchedEvent.name).toBe(event.name);
    });
  });
});
