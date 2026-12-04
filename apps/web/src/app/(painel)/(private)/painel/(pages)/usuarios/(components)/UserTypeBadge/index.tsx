import Badge from '@/shared/components/ui/badge';
import { UserTypeEnum, UserTypeOptions } from '@/shared/types/dtos';

export function UserTypeBadge({ type }: { type: UserTypeEnum }) {
    const label = UserTypeOptions.find(option => option.value === type)?.label ?? type;

    return (
        <Badge variant="light" size="sm" color={type === UserTypeEnum.ADMIN ? 'primary' : 'light'}>
            {label}
        </Badge>
    );
}
