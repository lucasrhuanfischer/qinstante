import { Module } from '@nestjs/common';

import { GetSignUpPasswordlessStatusController } from './getSignUpPasswordlessStatus.controller';
import { GetSignUpPasswordlessStatusService } from './getSignUpPasswordlessStatus.service';

@Module({
  controllers: [GetSignUpPasswordlessStatusController],
  providers: [GetSignUpPasswordlessStatusService],
})
export class GetSignUpPasswordlessStatusModule {}
