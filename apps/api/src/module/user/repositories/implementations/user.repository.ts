import { Injectable } from '@nestjs/common';
import { Prisma, UserModel } from '@prisma/client';

import User from '../../domain/user/user';
import UserEmail from '../../domain/user/userEmail';
import UserMapper from '../../mappers/user.mapper';
import { IUserRepository, ListUserByQuery } from '../user.repository.interface';

import { PaginatedResult } from '@/shared/core/infra/pagination.interface';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { filledArray, isEmpty } from '@/shared/core/utils/undefinedHelpers';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';

const SORTABLE_FIELDS = ['name', 'email', 'type', 'createdAt'];

@Injectable()
export class UserRepository extends BaseRepository<'userModel', User, UserModel> implements IUserRepository {
  mapper = UserMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('userModel', prisma, als);
  }

  async list(query?: ListUserByQuery): Promise<PaginatedResult<User>> {
    const { page, take, skip, term } = this.getPaginationParams(query);

    const where: Prisma.UserModelWhereInput = {
      ...(filledArray(query?.types) && { type: { in: query.types } }),
      ...(!isEmpty(term) && {
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy = this.buildOrderBy(query);
    const manager = query?.includeDeleted ? this.managerIncludingDeleted() : this.manager();

    const [users, total] = await Promise.all([
      await manager.findMany({ skip, take, where, orderBy }),
      await manager.count({ where }),
    ]);

    return {
      data: users.map(this.mapper.toDomain),
      meta: this.buildPaginationMeta(total, page, take),
    };
  }

  private buildOrderBy(query?: ListUserByQuery): Prisma.UserModelOrderByWithRelationInput {
    const field = String(query?.orderBy ?? '');
    const isSortable = SORTABLE_FIELDS.includes(field) && ['asc', 'desc'].includes(query?.order);

    return isSortable ? { [field]: query.order } : { createdAt: 'desc' };
  }

  async findByEmail(email: string | UserEmail): Promise<User | null> {
    const emailValue = email instanceof UserEmail ? email.value : email;

    const user = await this.manager().findUnique({
      where: { email: emailValue },
    });

    return this.mapper.toDomainOrNull(user);
  }

  async findByIdIncludingDeleted(id: string): Promise<User | null> {
    const user = await this.managerIncludingDeleted().findUnique({ where: { id } });

    return this.mapper.toDomainOrNull(user);
  }

  async findByEmailIncludingDeleted(email: string | UserEmail): Promise<User | null> {
    const emailValue = email instanceof UserEmail ? email.value : email;

    const user = await this.managerIncludingDeleted().findUnique({
      where: { email: emailValue },
    });

    return this.mapper.toDomainOrNull(user);
  }

  async restore(user: User): Promise<User> {
    const { id, ...data } = await this.mapper.toPersistence(user);

    const restored = await this.manager().update({
      where: { id },
      data: { ...data, deletedAt: null },
    });

    return this.mapper.toDomain(restored);
  }
}
