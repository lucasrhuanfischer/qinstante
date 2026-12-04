import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import FindUserByIdErrors from './findUserById.error';
import { FindUserByIdService } from './findUserById.service';

import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { UserTypeEnum } from '@/shared/types/user/user';

describe('FindUserByIdService', () => {
  let service: FindUserByIdService;

  const userRepoMock = new FakeUserRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindUserByIdService,
        {
          provide: IUserRepositorySymbol,
          useValue: userRepoMock,
        },
      ],
    }).compile();

    service = module.get<FindUserByIdService>(FindUserByIdService);
    jest.clearAllMocks();
  });

  it('should let a user read their own data', async () => {
    const user = fakeUser();

    userRepoMock.findById.mockResolvedValueOnce(user);

    await expect(service.execute(user.id.toValue(), user)).resolves.toBe(user);
  });

  it('should let an admin read any user', async () => {
    const admin = fakeUser({ type: UserTypeEnum.ADMIN });
    const user = fakeUser();

    userRepoMock.findByIdIncludingDeleted.mockResolvedValueOnce(user);

    await expect(service.execute(user.id.toValue(), admin)).resolves.toBe(user);
  });

  it('should let an admin read a deleted user', async () => {
    const admin = fakeUser({ type: UserTypeEnum.ADMIN });
    const deletedUser = fakeUser({ deletedAt: new Date() });

    userRepoMock.findByIdIncludingDeleted.mockResolvedValueOnce(deletedUser);

    const result = await service.execute(deletedUser.id.toValue(), admin);

    expect(result.deletedAt).toBeInstanceOf(Date);
    expect(userRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should hide other users from a common user', async () => {
    const requester = fakeUser();
    const other = fakeUser();

    await expect(service.execute(other.id.toValue(), requester)).rejects.toThrow(
      FindUserByIdErrors.NotFoundError,
    );

    expect(userRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should throw a not found error if user does not exist', async () => {
    const admin = fakeUser({ type: UserTypeEnum.ADMIN });

    await expect(service.execute(faker.string.uuid(), admin)).rejects.toThrow(FindUserByIdErrors.NotFoundError);
  });
});
