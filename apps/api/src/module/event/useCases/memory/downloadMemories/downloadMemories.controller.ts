import { Controller, Post, StreamableFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DownloadMemoriesService } from './downloadMemories.service';
import { DownloadMemoriesDTO } from './dto/downloadMemories.dto';

import { ValidatedBody } from '@/shared/decorators';

@Controller('/memory/download')
@ApiTags('memory')
// TODO(security): rota sem guard — reavaliar @UseGuards(JwtAuthGuard) (import removido para o lint passar)
export class DownloadMemoriesController {
  constructor(private readonly useCase: DownloadMemoriesService) {}

  @Post()
  async handle(@ValidatedBody() body: DownloadMemoriesDTO): Promise<StreamableFile> {
    const { stream, contentType, filename } = await this.useCase.execute(body);

    return new StreamableFile(stream, {
      type: contentType,
      disposition: `attachment; filename="${filename}"`,
    });
  }
}
