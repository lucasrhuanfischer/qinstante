import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

import { IMailService, SendMailInput } from '../../mail.service.interface';

@Injectable()
export class NodemailerService implements IMailService {
  private readonly logger = new Logger(NodemailerService.name);
  private readonly from: string;
  private readonly transporter?: Transporter;

  constructor(private readonly config: ConfigService) {
    this.from = this.config.get('mail.from');

    const host = this.config.get<string>('mail.host');
    const user = this.config.get<string>('mail.user');

    if (host) {
      this.transporter = createTransport({
        host,
        port: this.config.get<number>('mail.port'),
        secure: this.config.get<boolean>('mail.secure'),
        auth: user ? { user, pass: this.config.get<string>('mail.pass') } : undefined,
      });
    }
  }

  async send({ to, subject, html, text }: SendMailInput): Promise<void> {
    // Sem SMTP configurado (ex.: dev) o fluxo segue sem e-mail. O log não leva destinatário nem corpo,
    // porque o corpo carrega links de acesso de uso único.
    if (!this.transporter) {
      this.logger.warn(`[MAIL:STUB] subject="${subject}" (SMTP não configurado; e-mail não enviado)`);
      return;
    }

    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html, text });
    } catch (error) {
      // Falha de e-mail não derruba o fluxo do usuário. Loga só os códigos: a mensagem do servidor SMTP
      // costuma repetir o endereço do destinatário.
      this.logger.error(
        `Falha ao enviar e-mail "${subject}" (code=${error?.code}, responseCode=${error?.responseCode})`,
      );
    }
  }
}
