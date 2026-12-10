import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

import { JwtAuthGuard } from './jwtAuth.guard';
import { JwtEventAuthGuard } from './jwtEventAuth.guard';

@Injectable()
export class JwtUserOrEventAuthGuard implements CanActivate {
  private readonly userGuard = new JwtAuthGuard();
  private readonly eventGuard = new JwtEventAuthGuard();

  canActivate(context: ExecutionContext) {
    const { headers } = context.switchToHttp().getRequest();

    if (headers.authorization) {
      return this.userGuard.canActivate(context);
    }

    if (headers['event-token']) {
      return this.eventGuard.canActivate(context);
    }

    throw new UnauthorizedException('Autenticação necessária');
  }
}
