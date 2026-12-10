import { Module } from '@nestjs/common';

import { ChallengeModule } from './challenge/challenge.module';
import { EventModule } from './event/event.module';
import { EventConfigModule } from './eventConfig/eventConfig.module';
import { EventGuestModule } from './eventGuest/eventGuest.module';
import { MemoryModule } from './memory/memory.module';

@Module({
  imports: [EventModule, EventConfigModule, EventGuestModule, MemoryModule, ChallengeModule],
})
export class EventApplicationModule {}
