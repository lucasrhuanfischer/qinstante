import MagicLink from '../domain/magicLink/magicLink';

import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';

export interface IMagicLinkRepository extends IBaseRepository<MagicLink> {
  findByToken(token: string): SingleEntityResponse<MagicLink>;
}

export const IMagicLinkRepositorySymbol = Symbol('IMagicLinkRepository');
