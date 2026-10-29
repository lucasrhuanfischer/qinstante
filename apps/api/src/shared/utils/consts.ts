export const SALT_ROUNDS = 12;

export const ACCESS_TOKEN_EXPIRE_DAYS = 7;
export const REFRESH_TOKEN_EXPIRE_DAYS = 30;

/** Refers to the access_token (ACCESS_TOKEN_EXPIRE_DAYS in milliseconds) */
export const EXPIRE_TOKEN_TIME = ACCESS_TOKEN_EXPIRE_DAYS * 24 * 60 * 60 * 1000;

export const MAX_EVENT_DAYS_RANGE = 7;

/** Limite de memórias para eventos em trial. */
export const TRIAL_MEMORY_LIMIT = 10;

/** Dias extras de acesso após o fim do evento em trial (availableUntil = endAt + N dias). */
export const TRIAL_ACCESS_DAYS = 7;

/** Janela móvel, em dias, do limite de criação de eventos trial por conta. */
export const TRIAL_CREATION_WINDOW_DAYS = 7;

/** Quantos eventos trial uma conta comum pode criar dentro de TRIAL_CREATION_WINDOW_DAYS. */
export const MAX_TRIALS_PER_WINDOW = 1;

/** TTL do token de magic link (single-use). */
export const MAGIC_LINK_EXPIRE_MINUTES = 30;
