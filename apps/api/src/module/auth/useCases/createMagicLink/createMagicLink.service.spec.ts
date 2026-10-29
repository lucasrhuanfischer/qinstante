import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { addMinutes } from 'date-fns';

import { CreateMagicLinkService } from './createMagicLink.service';

import MagicLink from '@/module/auth/domain/magicLink/magicLink';
import { IMagicLinkRepositorySymbol } from '@/module/auth/repositories/magicLink.repository.interface';
import { FakeMagicLinkRepository } from '@/module/auth/repositories/tests/repositories/fakeMagicLink.repository';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { IMailServiceSymbol } from '@/shared/services/mail/mail.service.interface';
import { FakeConfigService } from '@/shared/test/services';

describe('CreateMagicLinkService', () => {
  let service: CreateMagicLinkService;

  const frontendUrl = 'https://app.qinstante.test';
  const magicLinkRepoMock = new FakeMagicLinkRepository();
  const mailServiceMock = { send: jest.fn() };
  const configMock = new FakeConfigService();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateMagicLinkService,
        { provide: IMagicLinkRepositorySymbol, useValue: magicLinkRepoMock },
        { provide: IMailServiceSymbol, useValue: mailServiceMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    service = module.get<CreateMagicLinkService>(CreateMagicLinkService);
    jest.clearAllMocks();
    configMock.get.mockImplementation((key: string) => (key === 'app.frontendUrl' ? frontendUrl : undefined));
  });

  it('should store a single-use link for the user that expires in 30 minutes', async () => {
    const user = fakeUser();
    const before = new Date();

    await service.execute(user);

    const after = new Date();
    const magicLink: MagicLink = magicLinkRepoMock.create.mock.calls[0][0];

    expect(magicLinkRepoMock.create).toHaveBeenCalledTimes(1);
    expect(magicLink.userId.toValue()).toBe(user.id.toValue());
    expect(magicLink.token).toMatch(/^[0-9a-f]{64}$/);
    expect(magicLink.consumedAt).toBeUndefined();
    expect(magicLink.expiresAt.getTime()).toBeGreaterThanOrEqual(addMinutes(before, 30).getTime());
    expect(magicLink.expiresAt.getTime()).toBeLessThanOrEqual(addMinutes(after, 30).getTime());
  });

  it('should generate a different token on every request', async () => {
    const user = fakeUser();

    await service.execute(user);
    await service.execute(user);

    const [first, second] = magicLinkRepoMock.create.mock.calls.map(([link]: [MagicLink]) => link.token);

    expect(first).not.toBe(second);
  });

  it('should e-mail the user a link to the magic sign-in page of the frontend', async () => {
    const user = fakeUser();

    await service.execute(user);

    const { token } = magicLinkRepoMock.create.mock.calls[0][0] as MagicLink;
    const expectedLink = `${frontendUrl}/entrar/magic?token=${token}`;

    expect(configMock.get).toHaveBeenCalledWith('app.frontendUrl');
    expect(mailServiceMock.send).toHaveBeenCalledTimes(1);
    expect(mailServiceMock.send).toHaveBeenCalledWith({
      to: user.email.value,
      subject: 'Seu acesso ao Qinstante',
      html: expect.stringContaining(`<a href="${expectedLink}">${expectedLink}</a>`),
      text: expect.stringContaining(expectedLink),
    });
    expect(mailServiceMock.send.mock.calls[0][0].html).toContain('válido por 30 minutos');
  });

  it('should not send the e-mail when the link could not be stored', async () => {
    magicLinkRepoMock.create.mockRejectedValueOnce(new Error('database unavailable'));

    await expect(service.execute(fakeUser())).rejects.toThrow('database unavailable');
    expect(mailServiceMock.send).not.toHaveBeenCalled();
  });
});
