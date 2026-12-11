import * as yup from 'yup';

const CHALLENGE_TITLE_MESSAGE = 'O desafio deve ter de 3 a 120 caracteres.';
const CHALLENGE_PRIZE_MESSAGE = 'O prêmio pode ter no máximo 280 caracteres.';

export const challengeSchema = yup.object({
    title: yup
        .string()
        .trim()
        .required(CHALLENGE_TITLE_MESSAGE)
        .min(3, CHALLENGE_TITLE_MESSAGE)
        .max(120, CHALLENGE_TITLE_MESSAGE),
});

export const challengePrizeSchema = yup.object({
    prize: yup.string().trim().max(280, CHALLENGE_PRIZE_MESSAGE).optional(),
});

export type ChallengeSchema = yup.InferType<typeof challengeSchema>;
export type ChallengePrizeSchema = yup.InferType<typeof challengePrizeSchema>;
