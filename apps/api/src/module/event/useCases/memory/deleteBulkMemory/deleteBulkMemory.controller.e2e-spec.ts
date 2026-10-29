import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { insertFakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('DeleteBulkMemoryController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  let ownEventId: string;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
    ownEventId = (await insertFakeEvent({ userId: authInfos.userId })).id;

    jest.spyOn(S3StorageService.prototype, 'deleteBulk').mockResolvedValue(undefined);
  });

  describe('POST /v1/memory', () => {
    it('should soft delete the memories successfully', async () => {
      const memory1 = await insertFakeMemory({ eventId: ownEventId });
      const memory2 = await insertFakeMemory({ eventId: ownEventId });

      await request()
        .post(`/v1/memory/delete-bulk`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          memoryIds: [memory1.id, memory2.id],
        })
        .expect(HttpStatus.NO_CONTENT);

      const deletedMemory = await prisma.memoryModel.findMany({
        where: {
          id: {
            in: [memory1.id, memory2.id],
          },
        },
      });

      expect(deletedMemory).toHaveLength(2);
      expect(deletedMemory.every(({ deletedAt }) => deletedAt instanceof Date)).toBe(true);
    });

    it('should soft delete the memories and remove their files', async () => {
      const file1 = await insertFakeFile();
      const file2 = await insertFakeFile();

      const memory1 = await insertFakeMemory({ eventId: ownEventId, fileId: file1.id });
      const memory2 = await insertFakeMemory({ eventId: ownEventId, fileId: file2.id });

      await request()
        .post(`/v1/memory/delete-bulk`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          memoryIds: [memory1.id, memory2.id],
        })
        .expect(HttpStatus.NO_CONTENT);

      const deletedMemory = await prisma.memoryModel.findMany({
        where: {
          id: {
            in: [memory1.id, memory2.id],
          },
        },
      });

      const deletedFile = await prisma.fileModel.findMany({
        where: {
          id: {
            in: [file1.id, file2.id],
          },
        },
      });

      expect(deletedMemory).toHaveLength(2);
      expect(deletedMemory.every(({ deletedAt, fileId }) => deletedAt instanceof Date && fileId === null)).toBe(
        true,
      );
      expect(deletedFile).toHaveLength(0);
    });

    it('should return 404 and keep every memory when one of them belongs to another user', async () => {
      const ownMemory = await insertFakeMemory({ eventId: ownEventId });
      const foreignMemory = await insertFakeMemory();

      const response = await request()
        .post(`/v1/memory/delete-bulk`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .send({
          memoryIds: [ownMemory.id, foreignMemory.id],
        })
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe(
        'Algumas memórias não foram encontradas, atualize a página e tente novamente',
      );

      const untouchedMemories = await prisma.memoryModel.findMany({
        where: {
          id: {
            in: [ownMemory.id, foreignMemory.id],
          },
        },
      });

      expect(untouchedMemories).toHaveLength(2);
      expect(untouchedMemories.every(({ deletedAt }) => deletedAt === null)).toBe(true);
    });
  });
});
