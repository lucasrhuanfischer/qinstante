import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { VerifyMagicLinkDTO } from './dto/verifyMagicLink.dto';
import { VerifyMagicLinkService } from './verifyMagicLink.service';

import { SignInResponseDTO } from '@/module/auth/useCases/signIn/dto/signIn.response.dto';
import UserMapper from '@/module/user/mappers/user.mapper';
import { ValidatedBody } from '@/shared/decorators';

@Controller('/auth/magic-link/verify')
@ApiTags('auth')
export class VerifyMagicLinkController {
  constructor(private readonly useCase: VerifyMagicLinkService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handle(@ValidatedBody() body: VerifyMagicLinkDTO): Promise<SignInResponseDTO> {
    const { user, tokens } = await this.useCase.execute(body);

    return { data: UserMapper.toDTO(user), meta: { tokens } };
  }
}
