import { faker } from '@faker-js/faker';
import { addMinutes } from 'date-fns';

import MagicLink from '@/module/auth/domain/magicLink/magicLink';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

interface FakeMagicLinkOverrides {
  userId?: string;
  token?: string;
  expiresAt?: Date;
  consumedAt?: Date | null;
}

export function fakeMagicLink(overrides?: FakeMagicLinkOverrides): MagicLink {
  return MagicLink.create(
    {
      userId: UniqueEntityID.create(overrides?.userId),
      token: overrides?.token ?? faker.string.uuid(),
      expiresAt: overrides?.expiresAt ?? addMinutes(new Date(), 30),
      consumedAt: overrides?.consumedAt ?? undefined,
    },
    UniqueEntityID.create(),
  );
}
