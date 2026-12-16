import { Controller, HttpCode, HttpStatus, Post, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DownloadMostLikedMemoriesService } from './downloadMostLikedMemories.service';

import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('memory')
@UseGuards(JwtAuthGuard)
export class DownloadMostLikedMemoriesController {
  constructor(private readonly useCase: DownloadMostLikedMemoriesService) {}

  @Post('/:eventId/memory/most-liked/download')
  @HttpCode(HttpStatus.OK)
  async handle(@ValidatedParams('eventId') eventId: string, @GetUser() user: User): Promise<StreamableFile> {
    const { stream, contentType, filename } = await this.useCase.execute({
      eventId,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });

    return new StreamableFile(stream, {
      type: contentType,
      disposition: `attachment; filename="${filename}"`,
    });
  }
}
