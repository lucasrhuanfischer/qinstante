import { Inject, Injectable } from '@nestjs/common';

import { UpdateUserPasswordDTO } from './dto/updateUserPassword.dto';
import UpdateUserPasswordErrors from './updateUserPassword.error';

import User from '@/module/user/domain/user/user';
import UserPassword from '@/module/user/domain/user/userPassword';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Injectable()
export class UpdateUserPasswordService {
  constructor(@Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository) {}

  async execute(dto: UpdateUserPasswordDTO) {
    const currentUser = await this.userRepo.findById(dto.id);

    if (!currentUser) {
      throw new UpdateUserPasswordErrors.NotFoundError();
    }

    const password = UserPassword.create({ value: dto.password, hashed: false });

    const user = User.create(
      {
        name: currentUser.name,
        email: currentUser.email,
        type: currentUser.type,
        password,
        createdAt: currentUser.createdAt,
        updatedAt: currentUser.updatedAt,
        deletedAt: currentUser.deletedAt,
      },
      currentUser.id,
    );

    return this.userRepo.update(user);
  }
}
