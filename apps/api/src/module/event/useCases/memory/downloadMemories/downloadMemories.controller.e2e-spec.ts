import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { Readable } from 'stream';

import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { insertFakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedEvent, { IAuthenticatedEventData } from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

const createMockReadableStream = (): Readable => {
  const stream = new Readable({
    read() {
      this.push('mock file content');
      this.push(null);
    },
  });
  return stream;
};

describe('DownloadMemoriesController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let guestInfos: IAuthenticatedEventData;
  let otherGuestInfos: IAuthenticatedEventData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
    guestInfos = await getAuthenticatedEvent(uuid(), authInfos.userId);
    otherGuestInfos = await getAuthenticatedEvent(uuid(), (await getAuthenticatedUser(uuid())).userId);

    jest
      .spyOn(S3StorageService.prototype, 'getFile')
      .mockImplementation(async () => createMockReadableStream());
  });

  const insertMemoryWithFile = async (eventId: string, hidden = false) => {
    const file = await insertFakeFile();

    return insertFakeMemory({ eventId, fileId: file.id, hidden });
  };

  describe('POST /v1/memory/download', () => {
    it('should download memories of an event owned by the user', async () => {
      const memories = [
        await insertMemoryWithFile(guestInfos.eventId),
        await insertMemoryWithFile(guestInfos.eventId, true),
      ];

      const result = await request()
        .post(`/v1/memory/download`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          memoryIds: memories.map(({ id }) => id),
        })
        .expect(HttpStatus.CREATED);

      expect(result.headers['content-type']).toBe('application/zip');
      expect(result.headers['content-disposition']).toBe('attachment; filename="memories.zip"');

      expect(result.body).toBeDefined();
    });

    it('should return 401 without any token', async () => {
      const memory = await insertMemoryWithFile(guestInfos.eventId);

      await request()
        .post(`/v1/memory/download`)
        .send({ memoryIds: [memory.id] })
        .expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return 404 when a memory belongs to an event of another user', async () => {
      const ownMemory = await insertMemoryWithFile(guestInfos.eventId);
      const foreignMemory = await insertMemoryWithFile(otherGuestInfos.eventId);

      const result = await request()
        .post(`/v1/memory/download`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({ memoryIds: [ownMemory.id, foreignMemory.id] })
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Memória não encontrada');
    });

    it('should let the guest download a visible memory of the event', async () => {
      const memory = await insertMemoryWithFile(guestInfos.eventId);

      await request()
        .post(`/v1/memory/download`)
        .set('event-token', guestInfos.accessToken)
        .send({ memoryIds: [memory.id] })
        .expect(HttpStatus.CREATED);
    });

    it('should return 404 when the guest asks for a hidden memory', async () => {
      const memory = await insertMemoryWithFile(guestInfos.eventId, true);

      await request()
        .post(`/v1/memory/download`)
        .set('event-token', guestInfos.accessToken)
        .send({ memoryIds: [memory.id] })
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should return 404 to the guest of another event', async () => {
      const memory = await insertMemoryWithFile(guestInfos.eventId);

      await request()
        .post(`/v1/memory/download`)
        .set('event-token', otherGuestInfos.accessToken)
        .send({ memoryIds: [memory.id] })
        .expect(HttpStatus.NOT_FOUND);
    });
  });
});
