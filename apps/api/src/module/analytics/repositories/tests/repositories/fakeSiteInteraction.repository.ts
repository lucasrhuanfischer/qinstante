import { ISiteInteractionRepository } from '../../siteInteraction.repository.interface';

import SiteInteraction from '@/module/analytics/domain/siteInteraction/siteInteraction';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeSiteInteractionRepository
  extends FakeBaseRepository<SiteInteraction>
  implements ISiteInteractionRepository
{
  countInteractions = jest.fn();
  sumInteractions = jest.fn();
  sumInteractionsByDay = jest.fn();
  countAccountsByDay = jest.fn();
  countEventsByDay = jest.fn();
}
