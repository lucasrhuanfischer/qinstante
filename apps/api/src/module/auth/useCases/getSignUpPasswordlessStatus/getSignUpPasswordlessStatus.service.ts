import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SignUpPasswordlessStatusDTO } from './dto/getSignUpPasswordlessStatus.response.dto';

@Injectable()
export class GetSignUpPasswordlessStatusService {
  constructor(private readonly config: ConfigService) {}

  execute(): SignUpPasswordlessStatusDTO {
    return { enabled: this.config.get<boolean>('trial.signupEnabled') === true };
  }
}
