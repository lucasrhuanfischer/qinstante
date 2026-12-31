import { EventTypeEnum } from '@/shared/types/event/event';

export const MAX_CHALLENGES_PER_EVENT = 50;

export const MAX_CHALLENGE_PRIZE_LENGTH = 280;

export const GUEST_CHALLENGE_LIST_PENDING_SIZE = 5;

export const GUEST_RANKING_TOP_SIZE = 10;

export const ORGANIZER_RANKING_PODIUM_SIZE = 3;

export const GUEST_RANKING_PODIUM_SIZE = 3;

export const DEFAULT_CHALLENGES: Record<EventTypeEnum, string[]> = {
  [EventTypeEnum.WEDDING]: [
    'Tire uma foto comendo um brigadeiro',
    'Tire uma foto com alguém que você não conhece',
    'Tire uma foto da noiva',
    'Tire uma foto dançando na pista',
    'Tire uma foto brindando com os noivos',
    'Tire uma selfie com os padrinhos',
    'Tire uma foto da mesa do bolo',
    'Tire uma foto com a pessoa mais velha da festa',
    'Tire uma foto da sua decoração favorita',
    'Tire uma foto do noivo',
  ],
  [EventTypeEnum.BIRTHDAY]: [
    'Tire uma foto na hora do parabéns',
    'Tire uma selfie com quem está fazendo aniversário',
    'Tire uma foto da mesa do bolo',
    'Tire uma foto comendo um brigadeiro',
    'Tire uma foto com alguém que você não conhece',
    'Tire uma foto dançando na pista',
    'Tire uma foto com a pessoa mais velha da festa',
    'Tire uma foto brindando com a sua mesa',
    'Recrie uma foto antiga com um amigo',
    'Tire uma foto da sua decoração favorita',
  ],
  [EventTypeEnum.FIFTEENTH_BIRTHDAY]: [
    'Tire uma foto com a debutante',
    'Tire uma foto da valsa',
    'Tire uma selfie com toda a sua mesa',
    'Tire uma foto dançando no meio da pista',
    'Tire uma foto da mesa do bolo',
    'Tire uma foto comendo um brigadeiro',
    'Tire uma foto com alguém que você não conhece',
    'Tire uma foto com a família da debutante',
    'Tire uma foto fazendo a pose mais divertida',
    'Tire uma foto da sua decoração favorita',
  ],
  [EventTypeEnum.CORPORATE]: [
    'Tire uma foto da abertura do evento',
    'Tire uma foto com alguém de outra área',
    'Tire uma selfie com o seu time',
    'Tire uma foto na pausa do café',
    'Tire uma foto com alguém que você acabou de conhecer',
    'Tire uma foto do momento que mais te marcou',
    'Tire uma foto com quem organizou o evento',
    'Tire uma foto dos bastidores',
    'Tire uma foto com alguém que trabalha em outra cidade',
    'Tire uma foto do seu lugar favorito do evento',
  ],
  [EventTypeEnum.OTHER]: [
    'Tire uma foto com alguém que você não conhece',
    'Tire uma selfie com a sua turma',
    'Tire uma foto brindando',
    'Tire uma foto dançando',
    'Tire uma foto da comida que você mais gostou',
    'Tire uma foto com a pessoa mais velha da festa',
    'Tire uma foto da sua decoração favorita',
    'Tire uma foto com quem organizou a festa',
    'Tire uma foto do momento mais divertido',
    'Tire uma foto fazendo a pose mais criativa',
  ],
};
