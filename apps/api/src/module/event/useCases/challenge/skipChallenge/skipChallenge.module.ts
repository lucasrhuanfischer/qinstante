import { Module } from '@nestjs/common';

import { SkipChallengeController } from './skipChallenge.controller';
import { SkipChallengeService } from './skipChallenge.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { FindCurrentChallengeModule } from '@/module/event/useCases/challenge/findCurrentChallenge/findCurrentChallenge.module';

@Module({
  imports: [EventRepositoryFactory, FindCurrentChallengeModule],
  controllers: [SkipChallengeController],
  providers: [SkipChallengeService],
})
export class SkipChallengeModule {}
