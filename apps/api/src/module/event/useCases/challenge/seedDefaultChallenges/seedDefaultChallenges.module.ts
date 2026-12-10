import { Module } from '@nestjs/common';

import { SeedDefaultChallengesService } from './seedDefaultChallenges.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  providers: [SeedDefaultChallengesService],
  exports: [SeedDefaultChallengesService],
})
export class SeedDefaultChallengesModule {}
