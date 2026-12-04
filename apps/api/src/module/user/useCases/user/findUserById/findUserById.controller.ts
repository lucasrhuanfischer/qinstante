import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FindUserByIdService } from './findUserById.service';

import User from '@/module/user/domain/user/user';
import { UserDetailsDTO } from '@/module/user/dto/userDetails.dto';
import UserMapper from '@/module/user/mappers/user.mapper';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';

@Controller('/user')
@ApiTags('user')
@UseGuards(JwtAuthGuard)
export class FindUserByIdController {
  constructor(private readonly useCase: FindUserByIdService) {}

  @Get('/:id')
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<UserDetailsDTO> {
    const { user: foundUser, eventsCount } = await this.useCase.execute(id, user);

    return { ...UserMapper.toDTO(foundUser), eventsCount };
  }
}
