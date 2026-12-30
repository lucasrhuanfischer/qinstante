import { Module } from '@nestjs/common';

import { RegisterSiteInteractionController } from './registerSiteInteraction.controller';
import { RegisterSiteInteractionService } from './registerSiteInteraction.service';

import { SiteInteractionRepository } from '@/module/analytics/repositories/implementations/siteInteraction.repository';
import { ISiteInteractionRepositorySymbol } from '@/module/analytics/repositories/siteInteraction.repository.interface';

@Module({
  controllers: [RegisterSiteInteractionController],
  providers: [
    RegisterSiteInteractionService,
    {
      provide: ISiteInteractionRepositorySymbol,
      useClass: SiteInteractionRepository,
    },
  ],
})
export class RegisterSiteInteractionModule {}
