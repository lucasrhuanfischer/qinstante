import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { RegisterSiteInteractionDTO } from './dto/registerSiteInteraction.dto';
import { RegisterSiteInteractionService } from './registerSiteInteraction.service';

import { ValidatedBody } from '@/shared/decorators';

// Rota sem guard: quem visita a landing ainda não tem conta.
@Controller('/site-interaction')
@ApiTags('siteInteraction')
export class RegisterSiteInteractionController {
  constructor(private readonly useCase: RegisterSiteInteractionService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@ValidatedBody() body: RegisterSiteInteractionDTO): Promise<void> {
    await this.useCase.execute(body);
  }
}
