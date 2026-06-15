import { ValidatedEmail } from '@/shared/decorators';

export class RequestMagicLinkDTO {
  @ValidatedEmail()
  email: string;
}
