import { Module } from '@nestjs/common';

import { GetSignUpPasswordlessStatusModule } from './getSignUpPasswordlessStatus/getSignUpPasswordlessStatus.module';
import { RefreshModule } from './refresh/refresh.module';
import { RequestMagicLinkModule } from './requestMagicLink/requestMagicLink.module';
import { SignInModule } from './signIn/signIn.module';
import { SignInByTokenModule } from './signInByToken/signInByToken.module';
import { SignUpModule } from './signUp/signUp.module';
import { SignUpPasswordlessModule } from './signUpPasswordless/signUpPasswordless.module';
import { VerifyMagicLinkModule } from './verifyMagicLink/verifyMagicLink.module';

@Module({
  imports: [
    SignUpModule,
    SignInModule,
    RefreshModule,
    SignInByTokenModule,
    SignUpPasswordlessModule,
    GetSignUpPasswordlessStatusModule,
    RequestMagicLinkModule,
    VerifyMagicLinkModule,
  ],
})
export class AuthModule {}
