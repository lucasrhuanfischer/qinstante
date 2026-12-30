import Entity from '@/shared/core/domain/Entity';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import GenericErrors from '@/shared/core/logic/genericErrors';
import Guard from '@/shared/core/logic/guard';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

export interface ISiteInteractionProps {
  sessionId: UniqueEntityID;
  type: SiteInteractionTypeEnum;
  source: SiteInteractionSourceEnum;
  createdAt?: Date;
}

export default class SiteInteraction extends Entity<ISiteInteractionProps> {
  private constructor(props: ISiteInteractionProps, id?: UniqueEntityID) {
    super(props, id);
  }

  get id(): UniqueEntityID {
    return this._id;
  }

  get sessionId(): UniqueEntityID {
    return this.props.sessionId;
  }

  get type(): SiteInteractionTypeEnum {
    return this.props.type;
  }

  get source(): SiteInteractionSourceEnum {
    return this.props.source;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  public static create(props: ISiteInteractionProps, id?: UniqueEntityID) {
    const guardedProps = Guard.againstNullOrUndefinedBulk([
      { argument: props.sessionId, argumentName: 'sessão' },
      { argument: props.type, argumentName: 'tipo da interação' },
      { argument: props.source, argumentName: 'origem da interação' },
    ]);

    if (!guardedProps.succeeded) {
      throw new GenericErrors.InvalidParam(guardedProps.message);
    }

    return new SiteInteraction(props, id);
  }
}
