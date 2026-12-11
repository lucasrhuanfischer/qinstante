import { ApiProperty } from '@nestjs/swagger';

import { ChallengeWindowState } from '../domain/event/event';

import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

const CHALLENGE_WINDOW_STATES: ChallengeWindowState[] = ['not_started', 'active', 'finished'];

export class CurrentChallengeItemDTO {
  @ApiUUIDProperty()
  id: string;

  @ApiProperty()
  title: string;
}

export class CurrentChallengeDTO {
  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ enum: CHALLENGE_WINDOW_STATES })
  state: ChallengeWindowState;

  @ApiProperty()
  startAt: Date;

  @ApiProperty()
  identified: boolean;

  @ApiProperty({ type: CurrentChallengeItemDTO, nullable: true })
  challenge: CurrentChallengeItemDTO | null;

  @ApiProperty()
  completed: number;

  @ApiProperty()
  total: number;
}

export class GuestRankingEntryDTO {
  @ApiProperty()
  position: number;

  @ApiProperty({ example: 'Ana S.' })
  name: string;

  @ApiProperty()
  points: number;
}

export class GuestRankingSelfDTO {
  @ApiProperty({ nullable: true })
  position: number | null;

  @ApiProperty()
  points: number;

  @ApiProperty({ example: 'Lucas M.' })
  name: string;

  @ApiProperty({
    nullable: true,
    description: 'Pontos que faltam para entrar no pódio; nulo no pódio ou sem pódio completo',
  })
  pointsToPodium: number | null;
}

export class GuestChallengeRankingDTO {
  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ enum: CHALLENGE_WINDOW_STATES })
  state: ChallengeWindowState;

  @ApiProperty({ nullable: true })
  prize: string | null;

  @ApiProperty({ type: [GuestRankingEntryDTO] })
  top: GuestRankingEntryDTO[];

  @ApiProperty({ type: GuestRankingSelfDTO, nullable: true })
  me: GuestRankingSelfDTO | null;
}

export class OrganizerRankingEntryDTO {
  @ApiUUIDProperty()
  guestId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  points: number;

  @ApiProperty({ nullable: true })
  position: number | null;

  @ApiProperty({ nullable: true })
  phone: string | null;

  @ApiProperty()
  disqualified: boolean;
}

export class OrganizerChallengeRankingDTO {
  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ nullable: true })
  prize: string | null;

  @ApiProperty({ type: [OrganizerRankingEntryDTO] })
  participants: OrganizerRankingEntryDTO[];
}
