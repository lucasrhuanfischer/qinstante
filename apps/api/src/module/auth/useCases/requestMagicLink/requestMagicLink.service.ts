import { Inject, Injectable } from '@nestjs/common';

import { RequestMagicLinkDTO } from './dto/requestMagicLink.dto';

import { CreateMagicLinkService } from '@/module/auth/useCases/createMagicLink/createMagicLink.service';
import { IUserRepository, IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';

@Injectable()
export class RequestMagicLinkService {
  constructor(
    @Inject(IUserRepositorySymbol) private readonly userRepo: IUserRepository,
    private readonly createMagicLink: CreateMagicLinkService,
  ) {}

  async execute(dto: RequestMagicLinkDTO): Promise<{ sent: true }> {
    const user = await this.userRepo.findByEmail(dto.email);

    // Envia o link só se a conta existir, mas sempre responde "sent: true"
    // para não vazar a existência (ou não) de uma conta com aquele e-mail.
    if (user) {
      await this.createMagicLink.execute(user);
    }

    return { sent: true };
  }
}
