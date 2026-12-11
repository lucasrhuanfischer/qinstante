import { Module } from '@nestjs/common';

import { CountEventGuestsController } from './countEventGuests.controller';
import { CountEventGuestsService } from './countEventGuests.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [CountEventGuestsController],
  providers: [CountEventGuestsService],
})
export class CountEventGuestsModule {}
