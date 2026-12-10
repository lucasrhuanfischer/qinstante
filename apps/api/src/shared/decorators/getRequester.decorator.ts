import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import type Event from '@/module/event/domain/event/event';
import type User from '@/module/user/domain/user/user';

export interface Requester {
  user?: User;
  event?: Event;
}

export const GetRequester = createParamDecorator((_: unknown, ctx: ExecutionContext): Requester => {
  const { user, event } = ctx.switchToHttp().getRequest();

  // Passport also writes the guest's event into `request.user`, so `request.event` decides who is calling.
  if (event) {
    return { event };
  }

  return { user };
});
