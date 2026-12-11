import { Module } from '@nestjs/common';

import { GetGuestChallengeRankingController } from './getGuestChallengeRanking.controller';
import { GetGuestChallengeRankingService } from './getGuestChallengeRanking.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [GetGuestChallengeRankingController],
  providers: [GetGuestChallengeRankingService],
})
export class GetGuestChallengeRankingModule {}
