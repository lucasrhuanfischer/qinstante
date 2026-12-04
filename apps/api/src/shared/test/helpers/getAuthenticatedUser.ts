import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { JwtService } from '@nestjs/jwt';
import { v4 as uuid } from 'uuid';

import { ITokenPayload, ITokenResponse, UserTypeEnum } from '@/shared/types/user';

export interface IAuthenticatedUserData {
  userId: string;
  accessToken: string;
  refreshToken: string;
}

const jwtService = new JwtService({
  secret: process.env.JWT_SECRET,
});

const jwtRefreshService = new JwtService({
  secret: process.env.JWT_REFRESH_SECRET,
});

async function generateToken(payload: ITokenPayload): Promise<ITokenResponse> {
  return {
    accessToken: await jwtService.signAsync(payload),
    refreshToken: await jwtRefreshService.signAsync(payload),
    expiresIn: Date.now() + 1000,
    expiresAt: Date.now() + 1000,
  };
}

const defaultUserId = uuid();

export default async function getAuthenticatedUser(
  userId = defaultUserId,
  type = UserTypeEnum.COMMON,
): Promise<IAuthenticatedUserData> {
  const user = await prisma.userModel.upsert({
    where: { id: userId, deletedAt: null },
    update: {},
    create: {
      id: userId,
      name: faker.person.fullName(),
      email: faker.internet.email(),
      password: faker.internet.password(),
      type,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    },
  });

  const now = Math.floor(Date.now() / 1000);
  const { accessToken, refreshToken } = await generateToken({
    sub: user.id,
    email: user.email,
    role: user.type as UserTypeEnum,
    iat: now,
    exp: now + 60 * 60, // 1 hora de expiração
  });

  return {
    userId: user.id,
    accessToken,
    refreshToken,
  };
}
