import { Module } from '@nestjs/common';

import { CreateChallengeModule } from './createChallenge/createChallenge.module';
import { DeleteChallengeModule } from './deleteChallenge/deleteChallenge.module';
import { FindCurrentChallengeModule } from './findCurrentChallenge/findCurrentChallenge.module';
import { GetGuestChallengeRankingModule } from './getGuestChallengeRanking/getGuestChallengeRanking.module';
import { GetOrganizerChallengeRankingModule } from './getOrganizerChallengeRanking/getOrganizerChallengeRanking.module';
import { ListChallengesModule } from './listChallenges/listChallenges.module';
import { SkipChallengeModule } from './skipChallenge/skipChallenge.module';
import { UpdateChallengeModule } from './updateChallenge/updateChallenge.module';
import { UpdateChallengePrizeModule } from './updateChallengePrize/updateChallengePrize.module';

@Module({
  imports: [
    ListChallengesModule,
    CreateChallengeModule,
    UpdateChallengeModule,
    DeleteChallengeModule,
    UpdateChallengePrizeModule,
    FindCurrentChallengeModule,
    SkipChallengeModule,
    GetGuestChallengeRankingModule,
    GetOrganizerChallengeRankingModule,
  ],
})
export class ChallengeModule {}
