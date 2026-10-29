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
    magicLinkRepoMock.consumeIfAvailable.mockResolvedValueOnce(true);
    userRepoMock.findById.mockResolvedValueOnce(user);
    jwtServiceMock.generateTokens.mockResolvedValueOnce({
      accessToken: 'mock.jwt.token',
      expiresIn: 1,
      expiresAt: 2,
    });

    const result = await service.execute({ token: magicLink.token });

    expect(magicLinkRepoMock.consumeIfAvailable).toHaveBeenCalledWith(magicLink.id, expect.any(Date));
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

    expect(magicLinkRepoMock.consumeIfAvailable).not.toHaveBeenCalled();
  });

  it('should throw MagicLinkExpired when the token is expired', async () => {
    magicLinkRepoMock.findByToken.mockResolvedValueOnce(
      fakeMagicLink({ expiresAt: subMinutes(new Date(), 5) }),
    );

    await expect(service.execute({ token: 'expired' })).rejects.toThrow(VerifyMagicLinkErrors.MagicLinkExpired);

    expect(magicLinkRepoMock.consumeIfAvailable).not.toHaveBeenCalled();
  });

  it('should let only one of two simultaneous exchanges of the same token through', async () => {
    const user = fakeUser();
    const magicLink = fakeMagicLink({ userId: user.id.toValue(), expiresAt: addMinutes(new Date(), 10) });
    let alreadyConsumed = false;
    const consumeOnce = async () => {
      if (alreadyConsumed) return false;
      alreadyConsumed = true;
      return true;
    };

    magicLinkRepoMock.findByToken.mockResolvedValueOnce(magicLink).mockResolvedValueOnce(magicLink);
    magicLinkRepoMock.consumeIfAvailable
      .mockImplementationOnce(consumeOnce)
      .mockImplementationOnce(consumeOnce);
    userRepoMock.findById.mockResolvedValueOnce(user);
    jwtServiceMock.generateTokens.mockResolvedValueOnce({
      accessToken: 'mock.jwt.token',
      expiresIn: 1,
      expiresAt: 2,
    });

    const results = await Promise.allSettled([
      service.execute({ token: magicLink.token }),
      service.execute({ token: magicLink.token }),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(VerifyMagicLinkErrors.MagicLinkInvalid);
    expect(jwtServiceMock.generateTokens).toHaveBeenCalledTimes(1);
  });

  it('should throw MagicLinkExpired when the token expires before it is consumed', async () => {
    const magicLink = fakeMagicLink({ expiresAt: addMinutes(new Date(), 10) });

    magicLinkRepoMock.findByToken.mockResolvedValueOnce(magicLink);
    magicLinkRepoMock.consumeIfAvailable.mockImplementationOnce(async () => {
      jest.useFakeTimers({ now: addMinutes(new Date(), 11) });
      return false;
    });

    try {
      await expect(service.execute({ token: magicLink.token })).rejects.toThrow(
        VerifyMagicLinkErrors.MagicLinkExpired,
      );
    } finally {
      jest.useRealTimers();
    }

    expect(userRepoMock.findById).not.toHaveBeenCalled();
  });
});
