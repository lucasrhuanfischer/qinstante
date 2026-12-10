import { Module } from '@nestjs/common';

import { GetOrganizerChallengeRankingController } from './getOrganizerChallengeRanking.controller';
import { GetOrganizerChallengeRankingService } from './getOrganizerChallengeRanking.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [GetOrganizerChallengeRankingController],
  providers: [GetOrganizerChallengeRankingService],
})
export class GetOrganizerChallengeRankingModule {}
