import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { addMinutes } from 'date-fns';

import { randomUUID } from 'crypto';

import MagicLink from '@/module/auth/domain/magicLink/magicLink';
import {
  IMagicLinkRepository,
  IMagicLinkRepositorySymbol,
} from '@/module/auth/repositories/magicLink.repository.interface';
import User from '@/module/user/domain/user/user';
import { IMailService, IMailServiceSymbol } from '@/shared/services/mail/mail.service.interface';
import { MAGIC_LINK_EXPIRE_MINUTES } from '@/shared/utils';

/**
 * Use case (camada de aplicação) compartilhado por signUpPasswordless e requestMagicLink.
 * Orquestra infra (repositório + e-mail + config); por isso NÃO é um serviço de domínio.
 */
@Injectable()
export class CreateMagicLinkService {
  constructor(
    @Inject(IMagicLinkRepositorySymbol) private readonly magicLinkRepo: IMagicLinkRepository,
    @Inject(IMailServiceSymbol) private readonly mailService: IMailService,
    private readonly config: ConfigService,
  ) {}

  /** Gera um magic link single-use, persiste e envia por e-mail. */
  async execute(user: User): Promise<void> {
    const token = `${randomUUID()}${randomUUID()}`.replace(/-/g, '');
    const expiresAt = addMinutes(new Date(), MAGIC_LINK_EXPIRE_MINUTES);

    const magicLink = MagicLink.create({ userId: user.id, token, expiresAt });

    await this.magicLinkRepo.create(magicLink);

    const link = `${this.config.get('app.frontendUrl')}/entrar/magic?token=${token}`;

    await this.mailService.send({
      to: user.email.value,
      subject: 'Seu acesso ao Qinstante',
      html:
        `<p>Olá! Use o link abaixo para acessar sua conta no Qinstante ` +
        `(válido por ${MAGIC_LINK_EXPIRE_MINUTES} minutos):</p>` +
        `<p><a href="${link}">${link}</a></p>` +
        `<p>Se você não solicitou este acesso, ignore este e-mail.</p>`,
      text: `Acesse sua conta no Qinstante: ${link}`,
    });
  }
}
