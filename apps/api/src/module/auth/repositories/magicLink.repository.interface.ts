import MagicLink from '../domain/magicLink/magicLink';

import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface IMagicLinkRepository extends IBaseRepository<MagicLink> {
  findByToken(token: string): SingleEntityResponse<MagicLink>;
  consumeIfAvailable(id: GenericId, consumedAt: Date): Promise<boolean>;
}

export const IMagicLinkRepositorySymbol = Symbol('IMagicLinkRepository');
