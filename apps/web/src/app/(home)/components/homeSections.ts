import { SiteInteractionSourceEnum } from '@/shared/types/dtos/analytics';

export const HOME_SECTIONS = {
    demonstracao: SiteInteractionSourceEnum.DEMO,
    fotografo: SiteInteractionSourceEnum.PHOTOGRAPHER,
    recursos: SiteInteractionSourceEnum.FEATURES,
    album: SiteInteractionSourceEnum.ALBUM,
    video: SiteInteractionSourceEnum.VIDEO,
    tipos: SiteInteractionSourceEnum.EVENT_TYPES,
    'como-funciona': SiteInteractionSourceEnum.HOW_IT_WORKS,
    preco: SiteInteractionSourceEnum.PRICING,
    faq: SiteInteractionSourceEnum.FAQ,
};

export type HomeSectionId = keyof typeof HOME_SECTIONS | 'inicio';

export const HEADER_LINKS: { id: HomeSectionId; label: string }[] = [
    { id: 'recursos', label: 'Recursos' },
    { id: 'tipos', label: 'Tipos de evento' },
    { id: 'video', label: 'Vídeo real' },
    { id: 'preco', label: 'Preço' },
    { id: 'faq', label: 'Dúvidas' },
];
