import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DeleteUserErrors from './deleteUser.error';
import { DeleteUserService } from './deleteUser.service';

import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

describe('DeleteUserService', () => {
  let service: DeleteUserService;

  const userRepoMock = new FakeUserRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteUserService,
        {
          provide: IUserRepositorySymbol,
          useValue: userRepoMock,
        },
      ],
    }).compile();

    service = module.get<DeleteUserService>(DeleteUserService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete a user successfully', async () => {
    const user = fakeUser();

    userRepoMock.delete.mockResolvedValueOnce(true);

    const result = await service.execute(user.id.toValue(), faker.string.uuid());

    expect(result).toBeUndefined();
    expect(userRepoMock.delete).toHaveBeenCalledWith(user.id.toValue());
  });

  it('should throw a not found error if user does not exist', async () => {
    userRepoMock.delete.mockResolvedValueOnce(false);

    await expect(service.execute(faker.string.uuid(), faker.string.uuid())).rejects.toThrow(
      DeleteUserErrors.NotFound,
    );
  });

  it('should throw when the admin tries to delete their own account', async () => {
    const adminId = faker.string.uuid();

    await expect(service.execute(adminId, adminId)).rejects.toThrow(DeleteUserErrors.CannotDeleteSelf);
    expect(userRepoMock.delete).not.toHaveBeenCalled();
  });
});
