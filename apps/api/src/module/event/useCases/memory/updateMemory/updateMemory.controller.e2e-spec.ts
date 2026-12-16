/* eslint-disable @typescript-eslint/no-unused-vars */
import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { HttpStatus } from '@nestjs/common';

import { MemoryRepository } from '@/module/event/repositories/implementations/memory.repository';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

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

describe('UpdateMemoryController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let ownEventId: string;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
    ownEventId = (await insertFakeEvent({ userId: authInfos.userId })).id;

    jest.spyOn(S3StorageService.prototype, 'upload').mockResolvedValue(faker.internet.url());
    jest.spyOn(S3StorageService.prototype, 'delete').mockResolvedValue(undefined);
  });

  describe('PUT /v1/memory/:id', () => {
    it('should update a memory successfully', async () => {
      const memory = await insertFakeMemory({ eventId: ownEventId });
      const newMessage = faker.lorem.words(3);

      const result = await request()
        .put(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('message', newMessage)
        .expect(HttpStatus.OK);

      const updatedMemory = await prisma.memoryModel.findUnique({
        where: {
          id: memory.id,
        },
      });
      expect(result.body.data.id).toBe(memory.id);
      expect(updatedMemory.message).toBe(newMessage);
    });

    it('should update a memory successfully with a new file', async () => {
      const memory = await insertFakeMemory({ eventId: ownEventId });
      const newMessage = faker.lorem.words(3);
      const file = makeFile();

      const result = await request()
        .put(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('message', newMessage)
        .attach('image', file.buffer, file.originalname)
        .expect(HttpStatus.OK);

      const updatedMemory = await prisma.memoryModel.findUnique({
        where: {
          id: memory.id,
        },
      });

      const newFile = await prisma.fileModel.findUnique({
        where: {
          id: updatedMemory.fileId,
        },
      });
      expect(result.body.data.id).toBe(memory.id);
      expect(updatedMemory.message).toBe(newMessage);
      expect(newFile.path).toBeDefined();
      expect(newFile.url).toBeDefined();
    });

    it('should return 404 and keep the memory when the event belongs to another user', async () => {
      const memory = await insertFakeMemory();

      const result = await request()
        .put(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('hidden', 'true')
        .expect(HttpStatus.NOT_FOUND);

      expect(result.body.message).toBe('Memória não encontrada');

      const untouchedMemory = await prisma.memoryModel.findUnique({ where: { id: memory.id } });

      expect(untouchedMemory.hidden).toBe(false);
    });
  });
  describe('like counter', () => {
    const likeWhileUpdating = () => {
      const original = MemoryRepository.prototype.findCompleteById;

      return jest.spyOn(MemoryRepository.prototype, 'findCompleteById').mockImplementationOnce(async function (
        this: MemoryRepository,
        id,
      ) {
        const memory = await original.call(this, id);
        await prisma.memoryModel.update({ where: { id: String(id) }, data: { likeCount: { increment: 1 } } });

        return memory;
      });
    };

    afterEach(() => jest.restoreAllMocks());

    it('should keep a like recorded while the organizer hides the photo', async () => {
      const memory = await insertFakeMemory({ eventId: ownEventId, likeCount: 7 });
      likeWhileUpdating();

      await request()
        .put(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .field('hidden', 'true')
        .expect(HttpStatus.OK);

      const stored = await prisma.memoryModel.findUnique({ where: { id: memory.id } });

      expect(stored.hidden).toBe(true);
      expect(stored.likeCount).toBe(8);
    });

    it('should keep the like counter when the photo is hidden and shown again in bulk', async () => {
      const memory = await insertFakeMemory({ eventId: ownEventId, likeCount: 4 });

      for (const hidden of [true, false]) {
        likeWhileUpdating();

        await request()
          .put('/v1/memory/bulk')
          .set('authorization', `Bearer ${authInfos.accessToken}`)
          .send({ memories: [{ id: memory.id, hidden }] })
          .expect(HttpStatus.OK);
      }

      const stored = await prisma.memoryModel.findUnique({ where: { id: memory.id } });

      expect(stored.hidden).toBe(false);
      expect(stored.likeCount).toBe(6);
    });
  });
});
