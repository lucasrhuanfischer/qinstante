import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateUserPasswordErrors from './updateUserPassword.error';
import { UpdateUserPasswordService } from './updateUserPassword.service';

import User from '@/module/user/domain/user/user';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('UpdateUserPasswordService', () => {
  let service: UpdateUserPasswordService;

  const userRepoMock = new FakeUserRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateUserPasswordService,
        {
          provide: IUserRepositorySymbol,
          useValue: userRepoMock,
        },
      ],
    }).compile();

    service = module.get<UpdateUserPasswordService>(UpdateUserPasswordService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should replace the password keeping the other fields', async () => {
    const user = fakeUser();
    const newPassword = 'nova-senha-123';

    userRepoMock.findById.mockResolvedValueOnce(user);
    userRepoMock.update.mockResolvedValueOnce(user.id.toValue());

    const result = await service.execute({ id: user.id.toValue(), password: newPassword });

    expect(result).toBe(user.id.toValue());

    const updated = userRepoMock.update.mock.calls[0][0] as User;

    expect(updated.id.equals(user.id)).toBe(true);
    expect(updated.name).toBe(user.name);
    expect(updated.email.value).toBe(user.email.value);
    expect(updated.type.value).toBe(user.type.value);
    expect(updated.password.isAlreadyHashed()).toBe(false);
    expect(await updated.password.compare(newPassword)).toBe(true);
  });

  it('should throw a not found error if user does not exist', async () => {
    await expect(service.execute({ id: faker.string.uuid(), password: 'nova-senha-123' })).rejects.toThrow(
      UpdateUserPasswordErrors.NotFoundError,
    );

    expect(userRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw an invalid param error if the password is too short', async () => {
    userRepoMock.findById.mockResolvedValueOnce(fakeUser());

    await expect(service.execute({ id: faker.string.uuid(), password: '123' })).rejects.toThrow(
      GenericErrors.InvalidParam,
    );

    expect(userRepoMock.update).not.toHaveBeenCalled();
  });
});
