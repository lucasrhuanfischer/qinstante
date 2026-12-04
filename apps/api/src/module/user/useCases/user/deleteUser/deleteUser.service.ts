import { Inject, Injectable } from '@nestjs/common';

import DeleteUserErrors from './deleteUser.error';

import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Injectable()
export class DeleteUserService {
  constructor(@Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository) {}

  async execute(id: string, requesterId: string) {
    if (id === requesterId) {
      throw new DeleteUserErrors.CannotDeleteSelf();
    }

    const deleted = await this.userRepo.delete(id);

    if (!deleted) {
      throw new DeleteUserErrors.NotFound();
    }
  }
}
