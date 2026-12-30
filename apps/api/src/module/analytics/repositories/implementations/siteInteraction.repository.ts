import { Injectable } from '@nestjs/common';
import { Prisma, SiteInteractionModel } from '@prisma/client';

import SiteInteraction from '../../domain/siteInteraction/siteInteraction';
import { InteractionCountDTO } from '../../dto/conversionReport.dto';
import SiteInteractionMapper from '../../mappers/siteInteraction.mapper';
import {
  ByDay,
  InteractionTotals,
  ISiteInteractionRepository,
  ReportPeriod,
  SalesTotals,
} from '../siteInteraction.repository.interface';

import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';
import { PaymentStatusEnum } from '@/shared/types/billing';
import { UserTypeEnum } from '@/shared/types/user';
import { EVENT_TIME_ZONE } from '@/shared/utils/eventDayHelpers';

const INTERACTION_TOTALS = Prisma.sql`
  COUNT(DISTINCT session_id) FILTER (
    WHERE type = ${SiteInteractionTypeEnum.PAGE_VIEW} AND source = ${SiteInteractionSourceEnum.HOME}
  )::int AS "visits",
  COUNT(DISTINCT session_id) FILTER (
    WHERE type = ${SiteInteractionTypeEnum.CREATE_EVENT_CLICK}
  )::int AS "createEventSessions",
  COUNT(*) FILTER (WHERE type = ${SiteInteractionTypeEnum.CREATE_EVENT_CLICK})::int AS "createEventClicks"
`;

function dayOf(column: Prisma.Sql) {
  return Prisma.sql`to_char(${column} AT TIME ZONE ${EVENT_TIME_ZONE}, 'YYYY-MM-DD') AS "date"`;
}

@Injectable()
export class SiteInteractionRepository
  extends BaseRepository<'siteInteractionModel', SiteInteraction, SiteInteractionModel>
  implements ISiteInteractionRepository
{
  mapper = SiteInteractionMapper;
  usesSoftDelete = false;

  constructor(prisma: PrismaService, als: Als) {
    super('siteInteractionModel', prisma, als);
  }

  async countInteractions({ start, end }: ReportPeriod): Promise<InteractionCountDTO[]> {
    return this.prisma.$queryRaw<InteractionCountDTO[]>`
      SELECT type, source, COUNT(DISTINCT session_id)::int AS "sessions", COUNT(*)::int AS "total"
      FROM site_interaction
      WHERE created_at BETWEEN ${start} AND ${end}
      GROUP BY type, source
    `;
  }

  async sumInteractions({ start, end }: ReportPeriod): Promise<InteractionTotals> {
    const [totals] = await this.prisma.$queryRaw<InteractionTotals[]>`
      SELECT ${INTERACTION_TOTALS}
      FROM site_interaction
      WHERE created_at BETWEEN ${start} AND ${end}
    `;

    return totals;
  }

  async sumInteractionsByDay({ start, end }: ReportPeriod): Promise<ByDay<InteractionTotals>[]> {
    return this.prisma.$queryRaw<ByDay<InteractionTotals>[]>`
      SELECT ${dayOf(Prisma.sql`created_at`)}, ${INTERACTION_TOTALS}
      FROM site_interaction
      WHERE created_at BETWEEN ${start} AND ${end}
      GROUP BY 1
    `;
  }

  // Contas e eventos apagados continuam contando: apagar um evento abandonado não desfaz o abandono.
  async countAccountsByDay({ start, end }: ReportPeriod): Promise<ByDay<{ accounts: number }>[]> {
    return this.prisma.$queryRaw<ByDay<{ accounts: number }>[]>`
      SELECT ${dayOf(Prisma.sql`created_at`)}, COUNT(*)::int AS "accounts"
      FROM "user"
      WHERE created_at BETWEEN ${start} AND ${end} AND type <> ${UserTypeEnum.ADMIN}
      GROUP BY 1
    `;
  }

  async countEventsByDay({ start, end }: ReportPeriod): Promise<ByDay<SalesTotals>[]> {
    return this.prisma.$queryRaw<ByDay<SalesTotals>[]>`
      SELECT
        ${dayOf(Prisma.sql`e.created_at`)},
        COUNT(*)::int AS "events",
        COUNT(*) FILTER (WHERE p.status = ${PaymentStatusEnum.APPROVED})::int AS "paidEvents",
        COUNT(*) FILTER (WHERE p.status <> ${PaymentStatusEnum.APPROVED})::int AS "unpaidEvents",
        COUNT(*) FILTER (WHERE p.id IS NULL)::int AS "freeEvents"
      FROM event e
      JOIN "user" u ON u.id = e.user_id
      LEFT JOIN payment p ON p.id = e.payment_id
      WHERE e.created_at BETWEEN ${start} AND ${end} AND u.type <> ${UserTypeEnum.ADMIN}
      GROUP BY 1
    `;
  }
}
