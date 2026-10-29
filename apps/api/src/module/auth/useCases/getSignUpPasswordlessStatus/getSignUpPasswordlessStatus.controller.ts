import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { SignUpPasswordlessStatusDTO } from './dto/getSignUpPasswordlessStatus.response.dto';
import { GetSignUpPasswordlessStatusService } from './getSignUpPasswordlessStatus.service';

@Controller('/auth/sign-up-passwordless')
@ApiTags('auth')
export class GetSignUpPasswordlessStatusController {
  constructor(private readonly useCase: GetSignUpPasswordlessStatusService) {}

  @Get('/status')
  handle(): SignUpPasswordlessStatusDTO {
    return this.useCase.execute();
  }
}
