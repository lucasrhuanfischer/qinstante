import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { LookupEventGuestDTO } from './dto/lookupEventGuest.dto';
import { LookupEventGuestResponseDTO } from './dto/lookupEventGuest.response.dto';
import { LookupEventGuestService } from './lookupEventGuest.service';

import Event from '@/module/event/domain/event/event';
import { ValidatedBody } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { EventEndAtGuard } from '@/shared/guards/eventEndAt.guard';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';

@Controller('/event-guest')
@ApiTags('event-guest')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class LookupEventGuestController {
  constructor(private readonly useCase: LookupEventGuestService) {}

  // POST para o telefone ir no corpo e não ficar gravado em URL de log.
  @Post('/lookup')
  @HttpCode(HttpStatus.OK)
  async handle(
    @ValidatedBody() body: LookupEventGuestDTO,
    @GetEvent() event: Event,
  ): Promise<LookupEventGuestResponseDTO> {
    return this.useCase.execute({ ...body, eventId: event.id.toValue() });
  }
}
