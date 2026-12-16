import { Module } from '@nestjs/common';

import { DownloadMostLikedMemoriesController } from './downloadMostLikedMemories.controller';
import { DownloadMostLikedMemoriesService } from './downloadMostLikedMemories.service';

import { EventRepositoryFactory } from '@/module/event/repositories/implementations/factories/event.repository.module';
import { DownloadMemoriesModule } from '@/module/event/useCases/memory/downloadMemories/downloadMemories.module';

@Module({
  imports: [EventRepositoryFactory, DownloadMemoriesModule],
  controllers: [DownloadMostLikedMemoriesController],
  providers: [DownloadMostLikedMemoriesService],
})
export class DownloadMostLikedMemoriesModule {}
