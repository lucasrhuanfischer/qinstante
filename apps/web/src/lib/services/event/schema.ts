import * as yup from 'yup';

export const createEventRequestSchema = yup.object({
    name: yup.string().required('Nome é obrigatório'),
    slug: yup.string().required('Link de acesso é obrigatório'),
    description: yup.string().optional(),
    dates: yup
        .tuple([yup.date().required(), yup.date().required()])
        .required('Datas de início e término são obrigatórias'),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
    userId: yup.string().optional().nullable(),
    availableUntil: yup.date().optional(),
});

export const updateEventRequestSchema = yup.object({
    name: yup.string().optional(),
    slug: yup.string().optional(),
    description: yup.string().optional(),
    dates: yup.tuple([yup.date().required(), yup.date().required()]).required(),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
    status: yup.string().optional(),
    userId: yup.string().optional().nullable(),
    availableUntil: yup.date().optional(),
});

export type CreateEventSchema = yup.InferType<typeof createEventRequestSchema>;
export type UpdateEventSchema = yup.InferType<typeof updateEventRequestSchema>;

const EVENT_SLUG_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*[a-zA-Z0-9]$/;

export const onboardingEventSchema = yup.object({
    name: yup.string().trim().required('Dê um nome ao evento'),
    date: yup.string().required('Escolha a data do evento'),
    slug: yup
        .string()
        .required('Escolha o link do evento')
        .min(3, 'O link precisa ter pelo menos 3 caracteres')
        .max(50, 'O link pode ter no máximo 50 caracteres')
        .matches(EVENT_SLUG_PATTERN, 'Use só letras, números e hífen, sem hífen no começo ou no fim'),
    description: yup.string().max(280, 'A mensagem pode ter no máximo 280 caracteres').optional(),
    image: yup.array().optional(),
    isForTesting: yup.boolean().optional(),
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
