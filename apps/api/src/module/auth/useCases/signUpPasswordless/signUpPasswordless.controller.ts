import { Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { SignUpPasswordlessDTO } from './dto/signUpPasswordless.dto';
import { SignUpPasswordlessService } from './signUpPasswordless.service';

import { SignInResponseDTO } from '@/module/auth/useCases/signIn/dto/signIn.response.dto';
import UserMapper from '@/module/user/mappers/user.mapper';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody } from '@/shared/decorators';

@Controller('/auth/sign-up-passwordless')
@ApiTags('auth')
export class SignUpPasswordlessController {
  constructor(
    private readonly useCase: SignUpPasswordlessService,
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handle(@ValidatedBody() body: SignUpPasswordlessDTO): Promise<SignInResponseDTO> {
    const { user, tokens } = await this.transactionManager.run(() => this.useCase.execute(body));

    return { data: UserMapper.toDTO(user), meta: { tokens } };
  }
}
