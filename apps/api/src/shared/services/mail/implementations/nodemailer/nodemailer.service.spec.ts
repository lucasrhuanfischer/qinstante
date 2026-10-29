import { faker } from '@faker-js/faker';
import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

import { NodemailerService } from './nodemailer.service';

import { FakeConfigService } from '@/shared/test/services';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

const makeConfig = (values: Record<string, unknown>) => {
  const config = new FakeConfigService();
  config.get.mockImplementation((key: string) => values[key]);
  return config;
};

const makeMagicLinkMail = () => {
  const token = faker.string.alphanumeric(64);
  const link = `http://localhost:3000/entrar/magic?token=${token}`;

  return {
    token,
    link,
    input: {
      to: faker.internet.email(),
      subject: 'Seu acesso ao Qinstante',
      html: `<p><a href="${link}">${link}</a></p>`,
      text: `Acesse sua conta no Qinstante: ${link}`,
    },
  };
};

describe('NodemailerService', () => {
  let warnSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('should log only the subject when SMTP is not configured', async () => {
    const service = new NodemailerService(makeConfig({ 'mail.host': undefined }));
    const { token, link, input } = makeMagicLinkMail();

    await service.send(input);

    expect(createTransport).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);

    const [logged] = warnSpy.mock.calls[0];

    expect(logged).toContain(input.subject);
    expect(logged).not.toContain(token);
    expect(logged).not.toContain(link);
    expect(logged).not.toContain(input.to);
  });

  it('should not log the recipient or the link when sending fails', async () => {
    const { token, link, input } = makeMagicLinkMail();
    const smtpError = Object.assign(new Error(`Recipient address rejected: <${input.to}>`), {
      code: 'EENVELOPE',
      responseCode: 550,
    });
    const sendMail = jest.fn().mockRejectedValue(smtpError);

    (createTransport as jest.Mock).mockReturnValue({ sendMail });

    const service = new NodemailerService(makeConfig({ 'mail.host': 'localhost', 'mail.port': 1025 }));

    await expect(service.send(input)).resolves.toBeUndefined();

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: input.to }));
    expect(errorSpy).toHaveBeenCalledTimes(1);

    const [logged] = errorSpy.mock.calls[0];

    expect(logged).toContain('EENVELOPE');
    expect(logged).not.toContain(input.to);
    expect(logged).not.toContain(token);
    expect(logged).not.toContain(link);
  });
});
