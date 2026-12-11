import { Module } from '@nestjs/common';

import { UpdateEventConfigController } from './updateEventConfig.controller';
import { UpdateEventConfigService } from './updateEventConfig.service';

import { IEventConfigRepositorySymbol } from '@/module/event/repositories/eventConfig.repository.interface';
import { EventConfigRepository } from '@/module/event/repositories/implementations/eventConfig.repository';
import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [UpdateEventConfigController],
  providers: [
    UpdateEventConfigService,
    {
      provide: IEventConfigRepositorySymbol,
      useClass: EventConfigRepository,
    },
  ],
})
export class UpdateEventConfigModule {}
