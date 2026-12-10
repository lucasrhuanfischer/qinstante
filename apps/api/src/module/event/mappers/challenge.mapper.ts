import { ChallengeModel } from '@prisma/client';

import Challenge from '../domain/challenge/challenge';
import { ChallengeDTO } from '../dto/challenge.dto';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

class BaseChallengeMapper extends Mapper<Challenge, ChallengeModel, ChallengeDTO> {
  toDomain(challenge: ChallengeModel): Challenge {
    return Challenge.create(
      {
        eventId: new UniqueEntityID(challenge.eventId),
        title: challenge.title,
        createdAt: challenge.createdAt,
        updatedAt: challenge.updatedAt,
        deletedAt: challenge.deletedAt,
      },
      new UniqueEntityID(challenge.id),
    );
  }

  toPersistence(challenge: Challenge): ChallengeModel {
    return {
      id: challenge.id.toValue(),
      eventId: challenge.eventId.toValue(),
      title: challenge.title,
      createdAt: challenge.createdAt,
      updatedAt: challenge.updatedAt,
      deletedAt: challenge.deletedAt,
    };
  }

  toDTO(challenge: Challenge): ChallengeDTO {
    return {
      id: challenge.id.toValue(),
      eventId: challenge.eventId.toValue(),
      title: challenge.title,
      createdAt: challenge.createdAt,
      updatedAt: challenge.updatedAt,
      deletedAt: challenge.deletedAt,
    };
  }
}

const ChallengeMapper = new BaseChallengeMapper();

export default ChallengeMapper;
