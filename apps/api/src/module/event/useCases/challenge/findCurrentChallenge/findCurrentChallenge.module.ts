import { Module } from '@nestjs/common';

import { FindCurrentChallengeController } from './findCurrentChallenge.controller';
import { FindCurrentChallengeService } from './findCurrentChallenge.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [FindCurrentChallengeController],
  providers: [FindCurrentChallengeService],
  exports: [FindCurrentChallengeService],
})
export class FindCurrentChallengeModule {}
