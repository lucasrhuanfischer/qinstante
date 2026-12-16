import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { addMinutes } from 'date-fns';
import { Response } from 'supertest';
import { v4 as uuid } from 'uuid';

import { Readable } from 'stream';

import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { insertFakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { insertFakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { S3StorageService } from '@/shared/services/fileStore/implementations/aws-s3/s3-storage.service';
import getAuthenticatedEvent from '@/shared/test/helpers/getAuthenticatedEvent';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

const CENTRAL_DIRECTORY_SIGNATURE = 0x02014b50;

const zipEntryNames = (zip: Buffer): string[] => {
  const names: string[] = [];

  for (let offset = 0; offset <= zip.length - 46; offset++) {
    if (zip.readUInt32LE(offset) !== CENTRAL_DIRECTORY_SIGNATURE) continue;

    const nameLength = zip.readUInt16LE(offset + 28);
    names.push(zip.subarray(offset + 46, offset + 46 + nameLength).toString('utf8'));
  }

  return names;
};

const binaryParser = (res: Response, callback: (err: Error, body: Buffer) => void) => {
  const stream = res as unknown as NodeJS.ReadableStream;
  const chunks: Buffer[] = [];
  stream.on('data', (chunk: Buffer) => chunks.push(chunk));
  stream.on('end', () => callback(null, Buffer.concat(chunks)));
};

describe('DownloadMostLikedMemoriesController (e2e)', () => {
  let owner: IAuthenticatedUserData;
  let otherUser: IAuthenticatedUserData;

  beforeAll(async () => {
    owner = await getAuthenticatedUser(uuid());
    otherUser = await getAuthenticatedUser(uuid());

    jest
      .spyOn(S3StorageService.prototype, 'getFile')
      .mockImplementation(async () => Readable.from(['mock file content']));
  });

  const createEvent = async (likesEnabled = true) =>
    (await insertFakeEvent({ userId: owner.userId, likesEnabled })).id;

  const insertPhoto = async (eventId: string, name: string, likeCount: number, extra = {}) => {
    const file = await insertFakeFile({ name });

    return insertFakeMemory({ eventId, fileId: file.id, likeCount, ...extra });
  };

  const download = (eventId: string, token: string) =>
    request()
      .post(`/v1/event/${eventId}/memory/most-liked/download`)
      .set('authorization', `Bearer ${token}`)
      .buffer(true)
      .parse(binaryParser);

  it('should download the most liked visible photos ranked by likes and then by the most recent', async () => {
    const eventId = await createEvent();
    const base = new Date();

    await insertPhoto(eventId, 'second.jpg', 3, { createdAt: base });
    await insertPhoto(eventId, 'first.jpg', 7, { createdAt: base });
    await insertPhoto(eventId, 'tie-older.jpg', 1, { createdAt: base });
    await insertPhoto(eventId, 'tie-newer.jpg', 1, { createdAt: addMinutes(base, 5) });
    await insertPhoto(eventId, 'hidden.jpg', 50, { hidden: true });
    await insertPhoto(eventId, 'no-likes.jpg', 0);

    const result = await download(eventId, owner.accessToken).expect(HttpStatus.OK);

    expect(result.headers['content-type']).toBe('application/zip');
    expect(result.headers['content-disposition']).toBe('attachment; filename="mais-curtidas.zip"');
    expect(zipEntryNames(result.body)).toEqual([
      '01_first.jpg',
      '02_second.jpg',
      '03_tie-newer.jpg',
      '04_tie-older.jpg',
    ]);
  });

  it('should limit the zip to 25 photos', async () => {
    const eventId = await createEvent();

    for (let index = 1; index <= 27; index++) {
      await insertPhoto(eventId, `photo-${index}.jpg`, index);
    }

    const result = await download(eventId, owner.accessToken).expect(HttpStatus.OK);
    const names = zipEntryNames(result.body);

    expect(names).toHaveLength(25);
    expect(names[0]).toBe('01_photo-27.jpg');
    expect(names[24]).toBe('25_photo-3.jpg');
  });

  it('should answer 400 when no photo has likes', async () => {
    const eventId = await createEvent();
    await insertPhoto(eventId, 'no-likes.jpg', 0);
    await insertPhoto(eventId, 'hidden.jpg', 4, { hidden: true });

    const result = await request()
      .post(`/v1/event/${eventId}/memory/most-liked/download`)
      .set('authorization', `Bearer ${owner.accessToken}`)
      .expect(HttpStatus.BAD_REQUEST);

    expect(result.body.message).toBe('Ainda não há fotos curtidas');
  });

  it('should answer 400 when likes are disabled in the event', async () => {
    const eventId = await createEvent(false);
    await insertPhoto(eventId, 'liked.jpg', 2);

    const result = await request()
      .post(`/v1/event/${eventId}/memory/most-liked/download`)
      .set('authorization', `Bearer ${owner.accessToken}`)
      .expect(HttpStatus.BAD_REQUEST);

    expect(result.body.message).toBe('As curtidas estão desativadas neste evento');
  });

  it('should answer 404 to another organizer', async () => {
    const eventId = await createEvent();
    await insertPhoto(eventId, 'liked.jpg', 2);

    const result = await request()
      .post(`/v1/event/${eventId}/memory/most-liked/download`)
      .set('authorization', `Bearer ${otherUser.accessToken}`)
      .expect(HttpStatus.NOT_FOUND);

    expect(result.body.message).toBe('Evento não encontrado');
  });

  it('should let an admin download the photos of any event', async () => {
    const admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    const eventId = await createEvent();
    await insertPhoto(eventId, 'liked.jpg', 2);

    const result = await download(eventId, admin.accessToken).expect(HttpStatus.OK);

    expect(zipEntryNames(result.body)).toEqual(['01_liked.jpg']);
  });

  it('should answer 401 without a token and to a guest token', async () => {
    const { eventId, accessToken } = await getAuthenticatedEvent(uuid(), owner.userId);
    await prisma.eventModel.update({ where: { id: eventId }, data: { likesEnabled: true } });
    await insertPhoto(eventId, 'liked.jpg', 2);

    await request().post(`/v1/event/${eventId}/memory/most-liked/download`).expect(HttpStatus.UNAUTHORIZED);

    await request()
      .post(`/v1/event/${eventId}/memory/most-liked/download`)
      .set('event-token', accessToken)
      .expect(HttpStatus.UNAUTHORIZED);
  });
});
