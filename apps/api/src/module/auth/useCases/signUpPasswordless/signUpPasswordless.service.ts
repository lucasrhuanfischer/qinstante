import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { randomUUID } from 'crypto';

import { SignUpPasswordlessDTO } from './dto/signUpPasswordless.dto';
import SignUpPasswordlessErrors from './signUpPasswordless.error';

import { CreateMagicLinkService } from '@/module/auth/useCases/createMagicLink/createMagicLink.service';
import User from '@/module/user/domain/user/user';
import UserEmail from '@/module/user/domain/user/userEmail';
import UserPassword from '@/module/user/domain/user/userPassword';
import UserType from '@/module/user/domain/user/userType';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { IJwtService, IJwtServiceSymbol } from '@/shared/services/jwt/jwt.interface';
import { UserTypeEnum } from '@/shared/types/user';

@Injectable()
export class SignUpPasswordlessService {
  constructor(
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    @Inject(IJwtServiceSymbol) private readonly jwtService: IJwtService,
    private readonly createMagicLink: CreateMagicLinkService,
    private readonly config: ConfigService,
  ) {}

  async execute(dto: SignUpPasswordlessDTO) {
    if (this.config.get<boolean>('trial.signupEnabled') !== true) {
      throw new SignUpPasswordlessErrors.SignUpDisabled();
    }

    const existingUser = await this.userRepo.findByEmail(dto.email);

    if (existingUser) {
      throw new SignUpPasswordlessErrors.EmailAlreadyExists();
    }

    const user = User.create({
      name: this.deriveName(dto.email),
      email: UserEmail.create(dto.email),
      // Conta passwordless: senha aleatória inutilizável (login só por magic link).
      password: UserPassword.create({ value: randomUUID(), hashed: false }),
      type: UserType.create(UserTypeEnum.COMMON),
    });

    const createdUser = await this.userRepo.create(user);

    // Já envia um magic link para o usuário voltar depois (sessão também é devolvida abaixo).
    await this.createMagicLink.execute(createdUser);

    const tokens = await this.jwtService.generateTokens({
      id: createdUser.id.toValue(),
      email: createdUser.email.value,
      role: createdUser.type.value,
    });

    return { user: createdUser, tokens };
  }

  /** Deriva um nome padrão a partir do e-mail (parte antes do @, capitalizada). Editável depois. */
  private deriveName(email: string): string {
    const localPart = email.split('@')[0] ?? '';
    const cleaned = localPart.replace(/[._-]+/g, ' ').trim();

    if (!cleaned) {
      return 'Usuário';
    }

    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
}
