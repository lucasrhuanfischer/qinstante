import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { CompleteExpiredEventsService } from './completeExpiredEvents.service';

@Injectable()
export class CompleteExpiredEventsJob {
  private readonly logger = new Logger(CompleteExpiredEventsJob.name);

  constructor(private readonly completeExpiredEventsService: CompleteExpiredEventsService) {}

  @Cron('5 0 * * *', { name: 'completeExpiredEvents', timeZone: 'America/Sao_Paulo' })
  async handle() {
    const completedCount = await this.completeExpiredEventsService.execute();

    this.logger.log(`${completedCount} expired event(s) marked as completed`);
  }
}
