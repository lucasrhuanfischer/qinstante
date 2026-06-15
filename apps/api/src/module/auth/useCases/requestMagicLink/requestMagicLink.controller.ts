import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { RequestMagicLinkDTO } from './dto/requestMagicLink.dto';
import { RequestMagicLinkService } from './requestMagicLink.service';

import { ValidatedBody } from '@/shared/decorators';

@Controller('/auth/magic-link')
@ApiTags('auth')
export class RequestMagicLinkController {
  constructor(private readonly useCase: RequestMagicLinkService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handle(@ValidatedBody() body: RequestMagicLinkDTO): Promise<{ sent: boolean }> {
    return this.useCase.execute(body);
  }
}
