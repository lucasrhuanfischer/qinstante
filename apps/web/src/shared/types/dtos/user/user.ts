import { BaseDTO } from '@/shared/types/utils';

export enum UserTypeEnum {
    ADMIN = 'admin',
    COMMON = 'common',
}

export interface UserDTO extends BaseDTO {
    name: string;
    email: string;
    type: UserTypeEnum;
}

export interface UserDetailsDTO extends UserDTO {
    eventsCount: number;
}

export const UserTypeOptions = [
    { value: UserTypeEnum.COMMON, label: 'Organizador' },
    { value: UserTypeEnum.ADMIN, label: 'Administrador' },
];
