import { Inject, Injectable } from '@nestjs/common';

import FindUserByIdErrors from './findUserById.error';

import {
  IEventRepository,
  IEventRepositorySymbol,
} from '@/module/event/repositories/event.repository.interface';
import User from '@/module/user/domain/user/user';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { UserTypeEnum } from '@/shared/types/user/user';

@Injectable()
export class FindUserByIdService {
  constructor(
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    @Inject(IEventRepositorySymbol) private readonly eventRepo: IEventRepository,
  ) {}

  async execute(id: string, requester: User) {
    const isAdmin = requester.type?.value === UserTypeEnum.ADMIN;
    const isSelf = requester.id.toValue() === id;

    if (!isAdmin && !isSelf) {
      throw new FindUserByIdErrors.NotFoundError();
    }

    const user = isAdmin ? await this.userRepo.findByIdIncludingDeleted(id) : await this.userRepo.findById(id);

    if (!user) {
      throw new FindUserByIdErrors.NotFoundError();
    }

    const eventsCount = await this.eventRepo.countByUserId(id);

    return { user, eventsCount };
  }
}
