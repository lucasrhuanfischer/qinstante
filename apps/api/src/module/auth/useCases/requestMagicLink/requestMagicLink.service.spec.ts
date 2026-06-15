import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { RequestMagicLinkService } from './requestMagicLink.service';

import { CreateMagicLinkService } from '@/module/auth/useCases/createMagicLink/createMagicLink.service';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

describe('RequestMagicLinkService', () => {
  let service: RequestMagicLinkService;

  const userRepoMock = new FakeUserRepository();
  const createMagicLinkMock = { execute: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RequestMagicLinkService,
        { provide: IUserRepositorySymbol, useValue: userRepoMock },
        { provide: CreateMagicLinkService, useValue: createMagicLinkMock },
      ],
    }).compile();

    service = module.get<RequestMagicLinkService>(RequestMagicLinkService);
    jest.clearAllMocks();
  });

  it('should send a magic link when the user exists', async () => {
    const user = fakeUser();

    userRepoMock.findByEmail.mockResolvedValueOnce(user);

    const result = await service.execute({ email: user.email.value });

    expect(createMagicLinkMock.execute).toHaveBeenCalledWith(user);
    expect(result).toEqual({ sent: true });
  });

  it('should return sent:true without sending when the user does not exist (no enumeration)', async () => {
    userRepoMock.findByEmail.mockResolvedValueOnce(null);

    const result = await service.execute({ email: faker.internet.email() });

    expect(createMagicLinkMock.execute).not.toHaveBeenCalled();
    expect(result).toEqual({ sent: true });
  });
});
