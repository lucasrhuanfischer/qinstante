import * as yup from 'yup';
import { ChallengeModeEnum, EventTypeEnum } from '@/shared/types/dtos';

const eventTypeSchema = yup
    .mixed<EventTypeEnum>()
    .oneOf(Object.values(EventTypeEnum), 'Escolha o tipo do evento')
    .required('Escolha o tipo do evento');

export const createEventRequestSchema = yup.object({
    name: yup.string().required('Nome é obrigatório'),
    slug: yup.string().required('Link de acesso é obrigatório'),
    type: eventTypeSchema,
    description: yup.string().optional(),
    dates: yup
        .tuple([yup.date().required(), yup.date().required()])
        .required('Datas de início e término são obrigatórias'),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
    challengesEnabled: yup.boolean().optional(),
    challengeMode: yup.mixed<ChallengeModeEnum>().oneOf(Object.values(ChallengeModeEnum)).optional(),
    likesEnabled: yup.boolean().optional(),
    userId: yup.string().optional().nullable(),
    availableUntil: yup.date().optional(),
});

export const updateEventRequestSchema = yup.object({
    name: yup.string().optional(),
    slug: yup.string().optional(),
    type: eventTypeSchema,
    description: yup.string().optional(),
    dates: yup.tuple([yup.date().required(), yup.date().required()]).required(),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
    status: yup.string().optional(),
    challengesEnabled: yup.boolean().optional(),
    challengeMode: yup.mixed<ChallengeModeEnum>().oneOf(Object.values(ChallengeModeEnum)).optional(),
    likesEnabled: yup.boolean().optional(),
    userId: yup.string().optional().nullable(),
    availableUntil: yup.date().optional(),
});

export type CreateEventSchema = yup.InferType<typeof createEventRequestSchema>;
export type UpdateEventSchema = yup.InferType<typeof updateEventRequestSchema>;

export const onboardingEventSchema = yup.object({
    type: eventTypeSchema,
    name: yup.string().trim().required('Dê um nome ao evento'),
    date: yup.string().required('Escolha a data do evento'),
    description: yup.string().max(280, 'A mensagem pode ter no máximo 280 caracteres').optional(),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
    challengesEnabled: yup.boolean().optional(),
    challengePrize: yup
        .string()
        .trim()
        .max(280, 'O prêmio pode ter no máximo 280 caracteres.')
        .when(['challengesEnabled', 'prizeEnabled'], ([challengesEnabled, prizeEnabled], schema) =>
            challengesEnabled && prizeEnabled
                ? schema.required('Escreva o prêmio ou desligue a opção de prêmio.')
                : schema.optional(),
        ),
    prizeEnabled: yup.boolean().optional(),
    acceptedTerms: yup.boolean().oneOf([true], 'Aceite os termos para continuar').required(),
});

export const onboardingAccountSchema = yup.object({
    hasAccount: yup.boolean().required(),
    name: yup.string().when('hasAccount', {
        is: false,
        then: schema => schema.trim().required('Informe seu nome'),
        otherwise: schema => schema.optional(),
    }),
    email: yup.string().trim().email('Informe um e-mail válido').required('Informe seu e-mail'),
    password: yup.string().required('Informe sua senha'),
});

export type OnboardingEventSchema = yup.InferType<typeof onboardingEventSchema>;
export type OnboardingAccountSchema = yup.InferType<typeof onboardingAccountSchema>;
