import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FileEventByIdResponseDTO } from './dto/fileEventById.response.dto';
import { FindEventByIdService } from './findEventById.service';

import EventMapper from '@/module/event/mappers/event.mapper';
import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('event')
@UseGuards(JwtAuthGuard)
export class FindEventByIdController {
  constructor(private readonly useCase: FindEventByIdService) {}

  @Get('/:id')
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<FileEventByIdResponseDTO> {
    const result = await this.useCase.execute({
      id,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });

    return EventMapper.toDTO(result);
  }
}
