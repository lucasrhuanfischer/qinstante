import { ValidatedDateString } from '@/shared/decorators';

export class FindConversionReportDTO {
  @ValidatedDateString('data inicial')
  startDate: string;

  @ValidatedDateString('data final')
  endDate: string;
}
