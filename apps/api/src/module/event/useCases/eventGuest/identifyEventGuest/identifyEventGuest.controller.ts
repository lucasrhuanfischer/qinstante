import { Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { IdentifyEventGuestDTO } from './dto/identifyEventGuest.dto';
import { IdentifyEventGuestResponseDTO } from './dto/identifyEventGuest.response.dto';
import { IdentifyEventGuestService } from './identifyEventGuest.service';

import Event from '@/module/event/domain/event/event';
import EventGuestMapper from '@/module/event/mappers/eventGuest.mapper';
import { GetEventSession, ValidatedBody } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { EventEndAtGuard } from '@/shared/guards/eventEndAt.guard';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { EventSession } from '@/shared/types/user';

@Controller('/event-guest')
@ApiTags('event-guest')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class IdentifyEventGuestController {
  constructor(private readonly useCase: IdentifyEventGuestService) {}

  @Post('/identify')
  async handle(
    @ValidatedBody() body: IdentifyEventGuestDTO,
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession,
  ): Promise<IdentifyEventGuestResponseDTO> {
    // Sem transactionManager.run de propósito: a tentativa de reentrada precisa ficar gravada mesmo quando o
    // nome não confere (409), senão o limite de tentativas por telefone nunca chega a bloquear.
    const { guest, token, returning } = await this.useCase.execute({
      ...body,
      eventId: event.id.toValue(),
      event,
      session,
    });

    return { data: EventGuestMapper.toDTO(guest), meta: { token, returning } };
  }
}
