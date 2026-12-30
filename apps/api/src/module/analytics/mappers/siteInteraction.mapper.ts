import { SiteInteractionModel } from '@prisma/client';

import SiteInteraction from '../domain/siteInteraction/siteInteraction';
import { SiteInteractionDTO } from '../dto/siteInteraction.dto';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

class BaseSiteInteractionMapper extends Mapper<SiteInteraction, SiteInteractionModel, SiteInteractionDTO> {
  toDomain(interaction: SiteInteractionModel): SiteInteraction {
    return SiteInteraction.create(
      {
        sessionId: UniqueEntityID.create(interaction.sessionId),
        type: interaction.type as SiteInteractionTypeEnum,
        source: interaction.source as SiteInteractionSourceEnum,
        createdAt: interaction.createdAt,
      },
      UniqueEntityID.create(interaction.id),
    );
  }

  toPersistence(interaction: SiteInteraction): SiteInteractionModel {
    return {
      id: interaction.id.toValue(),
      sessionId: interaction.sessionId.toValue(),
      type: interaction.type,
      source: interaction.source,
      createdAt: interaction.createdAt,
    };
  }

  toDTO(interaction: SiteInteraction): SiteInteractionDTO {
    return {
      id: interaction.id.toValue(),
      sessionId: interaction.sessionId.toValue(),
      type: interaction.type,
      source: interaction.source,
      createdAt: interaction.createdAt,
    };
  }
}

const SiteInteractionMapper = new BaseSiteInteractionMapper();

export default SiteInteractionMapper;
