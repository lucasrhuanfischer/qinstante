import { Module } from '@nestjs/common';

import { FindConversionReportController } from './findConversionReport.controller';
import { FindConversionReportService } from './findConversionReport.service';

import { SiteInteractionRepository } from '@/module/analytics/repositories/implementations/siteInteraction.repository';
import { ISiteInteractionRepositorySymbol } from '@/module/analytics/repositories/siteInteraction.repository.interface';

@Module({
  controllers: [FindConversionReportController],
  providers: [
    FindConversionReportService,
    {
      provide: ISiteInteractionRepositorySymbol,
      useClass: SiteInteractionRepository,
    },
  ],
})
export class FindConversionReportModule {}
