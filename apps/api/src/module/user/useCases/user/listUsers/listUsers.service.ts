import { Inject, Injectable } from '@nestjs/common';

import { ListUsersDTO } from './dto/listUsers.dto';

import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Injectable()
export class ListUsersService {
  constructor(@Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository) {}

  async execute(query?: ListUsersDTO) {
    return this.userRepo.list(query);
  }
}
