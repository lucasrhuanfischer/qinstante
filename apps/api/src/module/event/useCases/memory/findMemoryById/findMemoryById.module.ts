import { Module } from '@nestjs/common';

import { FindMemoryByIdController } from './findMemoryById.controller';
import { FindMemoryByIdService } from './findMemoryById.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { MemoryRepository } from '@/module/event/repositories/implementations/memory.repository';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';

@Module({
  imports: [EventRepositoryFactory],
  controllers: [FindMemoryByIdController],
  providers: [
    FindMemoryByIdService,
    {
      provide: IMemoryRepositorySymbol,
      useClass: MemoryRepository,
    },
  ],
})
export class FindMemoryByIdModule {}
