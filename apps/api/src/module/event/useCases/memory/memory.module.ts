import { Module } from '@nestjs/common';

import { CreateMemoryModule } from './createMemory/createMemory.module';
import { DeleteBulkMemoryModule } from './deleteBulkMemory/deleteBulkMemory.module';
import { DeleteMemoryModule } from './deleteMemory/deleteMemory.module';
import { DownloadMemoriesModule } from './downloadMemories/downloadMemories.module';
import { DownloadMostLikedMemoriesModule } from './downloadMostLikedMemories/downloadMostLikedMemories.module';
import { FindMemoryByIdModule } from './findMemoryById/findMemoryById.module';
import { LikeMemoryModule } from './likeMemory/likeMemory.module';
import { ListMemoriesModule } from './listMemories/listMemories.module';
import { UnlikeMemoryModule } from './unlikeMemory/unlikeMemory.module';
import { UpdateBulkMemoryModule } from './updateBulkMemory/updateBulkMemory.module';
import { UpdateMemoryModule } from './updateMemory/updateMemory.module';

@Module({
  imports: [
    CreateMemoryModule,
    DeleteMemoryModule,
    DeleteBulkMemoryModule,
    FindMemoryByIdModule,
    ListMemoriesModule,
    UpdateMemoryModule,
    DownloadMemoriesModule,
    UpdateBulkMemoryModule,
    LikeMemoryModule,
    UnlikeMemoryModule,
    DownloadMostLikedMemoriesModule,
  ],
})
export class MemoryModule {}
