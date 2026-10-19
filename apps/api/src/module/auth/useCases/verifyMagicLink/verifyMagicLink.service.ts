import { Inject, Injectable } from '@nestjs/common';

import { VerifyMagicLinkDTO } from './dto/verifyMagicLink.dto';
import VerifyMagicLinkErrors from './verifyMagicLink.error';

import {
  IMagicLinkRepository,
  IMagicLinkRepositorySymbol,
} from '@/module/auth/repositories/magicLink.repository.interface';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { IJwtService, IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';

@Injectable()
export class VerifyMagicLinkService {
  constructor(
    @Inject(IMagicLinkRepositorySymbol) private readonly magicLinkRepo: IMagicLinkRepository,
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    @Inject(IJwtServiceSymbol) private readonly jwtService: IJwtService,
  ) {}

  async execute(dto: VerifyMagicLinkDTO) {
    const magicLink = await this.magicLinkRepo.findByToken(dto.token);

    if (!magicLink || magicLink.isConsumed) {
      throw new VerifyMagicLinkErrors.MagicLinkInvalid();
    }

    if (magicLink.isExpired) {
      throw new VerifyMagicLinkErrors.MagicLinkExpired();
    }

    // single-use: consome o token antes de emitir a sessão.
    magicLink.consume();
    await this.magicLinkRepo.update(magicLink);

    const user = await this.userRepo.findById(magicLink.userId.toValue());

    if (!user) {
      throw new VerifyMagicLinkErrors.MagicLinkInvalid();
    }

    const tokens = await this.jwtService.generateTokens({
      id: user.id.toValue(),
      email: user.email.value,
      role: user.type.value,
    });

    return { user, tokens };
  }
}
