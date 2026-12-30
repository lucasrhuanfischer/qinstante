import { Inject, Injectable } from '@nestjs/common';

import { RegisterSiteInteractionDTO } from './dto/registerSiteInteraction.dto';

import SiteInteraction from '@/module/analytics/domain/siteInteraction/siteInteraction';
import {
  ISiteInteractionRepository,
  ISiteInteractionRepositorySymbol,
} from '@/module/analytics/repositories/siteInteraction.repository.interface';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

@Injectable()
export class RegisterSiteInteractionService {
  constructor(
    @Inject(ISiteInteractionRepositorySymbol)
    private readonly siteInteractionRepo: ISiteInteractionRepository,
  ) {}

  async execute({ sessionId, type, source }: RegisterSiteInteractionDTO): Promise<void> {
    await this.siteInteractionRepo.create(
      SiteInteraction.create({ sessionId: UniqueEntityID.create(sessionId), type, source }),
    );
  }
}
