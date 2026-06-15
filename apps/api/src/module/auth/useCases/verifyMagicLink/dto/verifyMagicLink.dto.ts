import { ValidatedString } from '@/shared/decorators';

export class VerifyMagicLinkDTO {
  @ValidatedString('token')
  token: string;
}
