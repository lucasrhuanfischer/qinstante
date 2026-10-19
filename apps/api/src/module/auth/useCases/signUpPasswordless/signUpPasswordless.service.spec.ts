import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import SignUpPasswordlessErrors from './signUpPasswordless.error';
import { SignUpPasswordlessService } from './signUpPasswordless.service';

import { CreateMagicLinkService } from '@/module/auth/useCases/createMagicLink/createMagicLink.service';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';
import { FakeJwtService } from '@/shared/test/services/fakeJwtService';

describe('SignUpPasswordlessService', () => {
  let service: SignUpPasswordlessService;

  const userRepoMock = new FakeUserRepository();
  const jwtServiceMock = new FakeJwtService();
  const createMagicLinkMock = { execute: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SignUpPasswordlessService,
        { provide: IUserRepositorySymbol, useValue: userRepoMock },
        { provide: IJwtServiceSymbol, useValue: jwtServiceMock },
        { provide: CreateMagicLinkService, useValue: createMagicLinkMock },
      ],
    }).compile();

    service = module.get<SignUpPasswordlessService>(SignUpPasswordlessService);
    jest.clearAllMocks();
  });

  it('should create a passwordless user, send a magic link and return a session', async () => {
    const user = fakeUser();

    userRepoMock.findByEmail.mockResolvedValueOnce(null);
    userRepoMock.create.mockResolvedValueOnce(user);
    jwtServiceMock.generateTokens.mockResolvedValueOnce({
      accessToken: 'mock.jwt.token',
      refreshToken: 'mock.refresh.token',
      expiresIn: 1,
      expiresAt: 2,
    });

    const result = await service.execute({ email: faker.internet.email() });

    expect(userRepoMock.create).toHaveBeenCalled();
    expect(createMagicLinkMock.execute).toHaveBeenCalledWith(user);
    expect(result.user).toBe(user);
    expect(result.tokens.accessToken).toBe('mock.jwt.token');
  });

  it('should throw EmailAlreadyExists when the email is already registered', async () => {
    userRepoMock.findByEmail.mockResolvedValueOnce(fakeUser());

    await expect(service.execute({ email: faker.internet.email() })).rejects.toThrow(
      SignUpPasswordlessErrors.EmailAlreadyExists,
    );

    expect(userRepoMock.create).not.toHaveBeenCalled();
    expect(createMagicLinkMock.execute).not.toHaveBeenCalled();
  });
});
