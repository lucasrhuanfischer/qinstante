import MagicLink from '@/module/auth/domain/magicLink/magicLink';
import { IMagicLinkRepository } from '@/module/auth/repositories/magicLink.repository.interface';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeMagicLinkRepository extends FakeBaseRepository<MagicLink> implements IMagicLinkRepository {
  findByToken = jest.fn();
  consumeIfAvailable = jest.fn();
}
