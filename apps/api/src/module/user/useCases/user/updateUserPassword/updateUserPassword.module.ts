import { Module } from '@nestjs/common';

import { UpdateUserPasswordController } from './updateUserPassword.controller';
import { UpdateUserPasswordService } from './updateUserPassword.service';

import { UserRepository } from '@/module/user/repositories/implementations/user.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Module({
  controllers: [UpdateUserPasswordController],
  providers: [
    UpdateUserPasswordService,
    {
      provide: IUserRepositorySymbol,
      useClass: UserRepository,
    },
  ],
})
export class UpdateUserPasswordModule {}
