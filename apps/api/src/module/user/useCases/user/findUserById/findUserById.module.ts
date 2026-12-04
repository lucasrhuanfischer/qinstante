import { Module } from '@nestjs/common';

import { FindUserByIdController } from './findUserById.controller';
import { FindUserByIdService } from './findUserById.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { UserRepository } from '@/module/user/repositories/implementations/user.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [FindUserByIdController],
  providers: [
    FindUserByIdService,
    {
      provide: IUserRepositorySymbol,
      useClass: UserRepository,
    },
  ],
})
export class FindUserByIdModule {}
