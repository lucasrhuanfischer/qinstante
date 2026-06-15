import { Module } from '@nestjs/common';

import { RequestMagicLinkController } from './requestMagicLink.controller';
import { RequestMagicLinkService } from './requestMagicLink.service';

import { CreateMagicLinkModule } from '@/module/auth/useCases/createMagicLink/createMagicLink.module';
import { UserRepository } from '@/module/user/repositories/implementations/user.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Module({
  imports: [CreateMagicLinkModule],
  controllers: [RequestMagicLinkController],
  providers: [
    RequestMagicLinkService,
    {
      provide: IUserRepositorySymbol,
      useClass: UserRepository,
    },
  ],
})
export class RequestMagicLinkModule {}
