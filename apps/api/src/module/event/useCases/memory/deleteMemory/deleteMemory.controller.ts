import { Controller, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DeleteMemoryService } from './deleteMemory.service';

import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtAuthGuard)
export class DeleteMemoryController {
  constructor(private readonly useCase: DeleteMemoryService) {}

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<void> {
    const isAdmin = user.type.value === UserTypeEnum.ADMIN;

    await this.useCase.execute({ id, userId: user.id.toValue(), isAdmin });
  }
}
