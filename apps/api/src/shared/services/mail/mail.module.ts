import { Global, Module } from '@nestjs/common';

import { NodemailerService } from './implementations/nodemailer/nodemailer.service';
import { IMailServiceSymbol } from './mail.service.interface';

@Global()
@Module({
  providers: [{ provide: IMailServiceSymbol, useClass: NodemailerService }],
  exports: [IMailServiceSymbol],
})
export class MailModule {}
