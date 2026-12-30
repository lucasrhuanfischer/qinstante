import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindConversionReportDTO } from './dto/findConversionReport.dto';
import { FindConversionReportService } from './findConversionReport.service';

import { ConversionReportDTO } from '@/module/analytics/dto/conversionReport.dto';
import { ValidatedQuery } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';

@Controller('/site-interaction/report')
@ApiTags('siteInteraction')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class FindConversionReportController {
  constructor(private readonly useCase: FindConversionReportService) {}

  @Get()
  async handle(@ValidatedQuery() query: FindConversionReportDTO): Promise<ConversionReportDTO> {
    return this.useCase.execute(query);
  }
}
