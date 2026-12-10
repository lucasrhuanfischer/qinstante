import { Module } from '@nestjs/common';

import { ListChallengesController } from './listChallenges.controller';
import { ListChallengesService } from './listChallenges.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [ListChallengesController],
  providers: [ListChallengesService],
})
export class ListChallengesModule {}
