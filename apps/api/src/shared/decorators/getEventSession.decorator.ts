import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import type { EventSession } from '@/shared/types/user';

export const GetEventSession = createParamDecorator((_: unknown, ctx: ExecutionContext): EventSession => {
  const { eventSession } = ctx.switchToHttp().getRequest();

  return eventSession;
});
