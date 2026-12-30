import { Module } from '@nestjs/common';

import { FindConversionReportModule } from './findConversionReport/findConversionReport.module';
import { RegisterSiteInteractionModule } from './registerSiteInteraction/registerSiteInteraction.module';

@Module({
  imports: [RegisterSiteInteractionModule, FindConversionReportModule],
})
export class SiteInteractionModule {}
