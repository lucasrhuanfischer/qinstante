import { Module } from '@nestjs/common';

import { SiteInteractionModule } from './siteInteraction/siteInteraction.module';

@Module({
  imports: [SiteInteractionModule],
})
export class AnalyticsApplicationModule {}
