import { Controller, Post, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DownloadMemoriesService } from './downloadMemories.service';
import { DownloadMemoriesDTO } from './dto/downloadMemories.dto';

import { GetRequester, Requester, ValidatedBody } from '@/shared/decorators';
import { JwtUserOrEventAuthGuard } from '@/shared/guards/jwtUserOrEventAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/memory/download')
@ApiTags('memory')
@UseGuards(JwtUserOrEventAuthGuard)
export class DownloadMemoriesController {
  constructor(private readonly useCase: DownloadMemoriesService) {}

  @Post()
  async handle(
    @GetRequester() { user, event }: Requester,
    @ValidatedBody() body: DownloadMemoriesDTO,
  ): Promise<StreamableFile> {
    const { stream, contentType, filename } = await this.useCase.execute({
      ...body,
      userId: user?.id.toValue(),
      isAdmin: user?.type.value === UserTypeEnum.ADMIN,
      guestEventId: event?.id.toValue(),
    });

    return new StreamableFile(stream, {
      type: contentType,
      disposition: `attachment; filename="${filename}"`,
    });
  }
}
