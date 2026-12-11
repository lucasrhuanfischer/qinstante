import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { AnonymizeExpiredEventGuestsService } from './anonymizeExpiredEventGuests.service';

@Injectable()
export class AnonymizeExpiredEventGuestsJob {
  private readonly logger = new Logger(AnonymizeExpiredEventGuestsJob.name);

  constructor(private readonly anonymizeExpiredEventGuestsService: AnonymizeExpiredEventGuestsService) {}

  @Cron('10 0 * * *', { name: 'anonymizeExpiredEventGuests', timeZone: 'America/Sao_Paulo' })
  async handle() {
    const anonymizedCount = await this.anonymizeExpiredEventGuestsService.execute();

    this.logger.log(`${anonymizedCount} guest phone(s) anonymized`);
  }
}
