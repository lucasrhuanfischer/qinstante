import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindMemoryByIdDTO } from './dto/findMemoryById.response.dto';
import { FindMemoryByIdService } from './findMemoryById.service';

import MemoryMapper from '@/module/event/mappers/memory.mapper';
import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtAuthGuard)
export class FindMemoryByIdController {
  constructor(private readonly useCase: FindMemoryByIdService) {}

  @Get('/:id')
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<FindMemoryByIdDTO> {
    const result = await this.useCase.execute({
      id,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });

    return MemoryMapper.toDTO(result);
  }
}
