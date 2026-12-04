import { Controller, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateUserPasswordDTO } from './dto/updateUserPassword.dto';
import { UpdateUserPasswordService } from './updateUserPassword.service';

import { ValidatedBody, ValidatedParams } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserRoleGuard } from '@/shared/guards/userRole.guard';
import { UpdateResponseDTO } from '@/shared/types/common';

@Controller('/user')
@ApiTags('user')
@UseGuards(JwtAuthGuard, UserRoleGuard)
export class UpdateUserPasswordController {
  constructor(private readonly useCase: UpdateUserPasswordService) {}

  @Put('/:id/password')
  async handle(
    @ValidatedBody() body: UpdateUserPasswordDTO,
    @ValidatedParams('id') id: string,
  ): Promise<UpdateResponseDTO> {
    const result = await this.useCase.execute({ ...body, id });

    return { id: result };
  }
}
