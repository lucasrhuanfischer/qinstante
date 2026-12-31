import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { insertFakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import getAuthenticatedUser from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';

describe('DeleteMemoryController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;
  const deleteStoredFile = jest.spyOn(S3StorageService.prototype, 'delete');

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
  });

  beforeEach(() => {
    deleteStoredFile.mockReset().mockResolvedValue(undefined);
  });

  describe('DELETE /v1/memory/:id', () => {
    it('should soft delete a memory successfully', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });
      const memory = await insertFakeMemory({ eventId: event.id });

      await request()
        .delete(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const deletedMemory = await prisma.memoryModel.findFirst({
        where: {
          id: memory.id,
        },
      });

      expect(deletedMemory.deletedAt).toBeInstanceOf(Date);
    });

    it('should delete the stored file together with the memory', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });
      const file = await insertFakeFile();
      const memory = await insertFakeMemory({ eventId: event.id, fileId: file.id });

      await request()
        .delete(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NO_CONTENT);

      const deletedFile = await prisma.fileModel.findFirst({ where: { id: file.id } });

      expect(deletedFile).toBeNull();
      expect(deleteStoredFile).toHaveBeenCalledWith(file.path);
    });

    it('should keep the memory when the stored file cannot be deleted', async () => {
      const event = await insertFakeEvent({ userId: authInfos.userId });
      const file = await insertFakeFile();
      const memory = await insertFakeMemory({ eventId: event.id, fileId: file.id });

      deleteStoredFile.mockRejectedValueOnce(new Error('storage unavailable'));

      await request()
        .delete(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.INTERNAL_SERVER_ERROR);

      const untouchedMemory = await prisma.memoryModel.findFirst({ where: { id: memory.id } });

      expect(untouchedMemory.deletedAt).toBeNull();
    });

    it('should return 404 and keep the memory when the event belongs to another user', async () => {
      const memory = await insertFakeMemory();

      const response = await request()
        .delete(`/v1/memory/${memory.id}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Memória não encontrada');

      const untouchedMemory = await prisma.memoryModel.findFirst({ where: { id: memory.id } });

      expect(untouchedMemory.deletedAt).toBeNull();
    });

    it('should return 404 when memory does not exist', async () => {
      const response = await request()
        .delete(`/v1/memory/${faker.string.uuid()}`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Memória não encontrada');
    });
  });
});
