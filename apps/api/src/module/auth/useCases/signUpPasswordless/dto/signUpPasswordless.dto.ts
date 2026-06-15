import { ValidatedEmail } from '@/shared/decorators';

export class SignUpPasswordlessDTO {
  @ValidatedEmail()
  email: string;
}
