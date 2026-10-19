import { Test, TestingModule } from '@nestjs/testing';
import { addMinutes, subMinutes } from 'date-fns';

import VerifyMagicLinkErrors from './verifyMagicLink.error';
import { VerifyMagicLinkService } from './verifyMagicLink.service';

import { IMagicLinkRepositorySymbol } from '@/module/auth/repositories/magicLink.repository.interface';
import { fakeMagicLink } from '@/module/auth/repositories/tests/entities/fakeMagicLink';
import { FakeMagicLinkRepository } from '@/module/auth/repositories/tests/repositories/fakeMagicLink.repository';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';
import { FakeJwtService } from '@/shared/test/services/fakeJwtService';

describe('VerifyMagicLinkService', () => {
  let service: VerifyMagicLinkService;

  const magicLinkRepoMock = new FakeMagicLinkRepository();
  const userRepoMock = new FakeUserRepository();
  const jwtServiceMock = new FakeJwtService();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VerifyMagicLinkService,
        { provide: IMagicLinkRepositorySymbol, useValue: magicLinkRepoMock },
        { provide: IUserRepositorySymbol, useValue: userRepoMock },
        { provide: IJwtServiceSymbol, useValue: jwtServiceMock },
      ],
    }).compile();

    service = module.get<VerifyMagicLinkService>(VerifyMagicLinkService);
    jest.clearAllMocks();
  });

  it('should consume the token and return a session for a valid token', async () => {
    const user = fakeUser();
    const magicLink = fakeMagicLink({
      userId: user.id.toValue(),
      expiresAt: addMinutes(new Date(), 10),
    });

    magicLinkRepoMock.findByToken.mockResolvedValueOnce(magicLink);
    magicLinkRepoMock.update.mockResolvedValueOnce(magicLink.id.toValue());
    userRepoMock.findById.mockResolvedValueOnce(user);
    jwtServiceMock.generateTokens.mockResolvedValueOnce({
      accessToken: 'mock.jwt.token',
      expiresIn: 1,
      expiresAt: 2,
    });

    const result = await service.execute({ token: magicLink.token });

    expect(magicLinkRepoMock.update).toHaveBeenCalled();
    expect(magicLink.isConsumed).toBe(true);
    expect(result.user).toBe(user);
    expect(result.tokens.accessToken).toBe('mock.jwt.token');
  });

  it('should throw MagicLinkInvalid when the token is not found', async () => {
    magicLinkRepoMock.findByToken.mockResolvedValueOnce(null);

    await expect(service.execute({ token: 'unknown' })).rejects.toThrow(VerifyMagicLinkErrors.MagicLinkInvalid);
  });

  it('should throw MagicLinkInvalid when the token was already consumed', async () => {
    magicLinkRepoMock.findByToken.mockResolvedValueOnce(fakeMagicLink({ consumedAt: new Date() }));

    await expect(service.execute({ token: 'used' })).rejects.toThrow(VerifyMagicLinkErrors.MagicLinkInvalid);

    expect(magicLinkRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw MagicLinkExpired when the token is expired', async () => {
    magicLinkRepoMock.findByToken.mockResolvedValueOnce(
      fakeMagicLink({ expiresAt: subMinutes(new Date(), 5) }),
    );

    await expect(service.execute({ token: 'expired' })).rejects.toThrow(VerifyMagicLinkErrors.MagicLinkExpired);

    expect(magicLinkRepoMock.update).not.toHaveBeenCalled();
  });
});
