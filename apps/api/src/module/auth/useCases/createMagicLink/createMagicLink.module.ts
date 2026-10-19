import { Module } from '@nestjs/common';

import { CreateMagicLinkService } from './createMagicLink.service';

import { MagicLinkRepository } from '@/module/auth/repositories/implementations/magicLink.repository';
import { IMagicLinkRepositorySymbol } from '@/module/auth/repositories/magicLink.repository.interface';

@Module({
  providers: [
    CreateMagicLinkService,
    {
      provide: IMagicLinkRepositorySymbol,
      useClass: MagicLinkRepository,
    },
  ],
  exports: [CreateMagicLinkService],
})
export class CreateMagicLinkModule {}
