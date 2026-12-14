import * as yup from 'yup';

const NAME_MESSAGE = 'Informe seu nome com 2 a 60 letras.';
const CONSENT_MESSAGE = 'Para participar, marque que você concorda com o uso do seu telefone.';

export const identifyEventGuestSchema = yup.object({
    phone: yup
        .string()
        .required('Informe um telefone com DDD, como (11) 98888-7777.')
        .test('phone-digits', 'Informe um telefone com DDD, como (11) 98888-7777.', value =>
            /^\d{10,11}$/.test((value ?? '').replace(/\D/g, '')),
        ),
    name: yup
        .string()
        .trim()
        .when('$isNewGuest', {
            is: true,
            then: schema => schema.required(NAME_MESSAGE).min(2, NAME_MESSAGE).max(60, NAME_MESSAGE),
            otherwise: schema => schema.optional(),
        }),
    acceptedTerms: yup.boolean().when('$isNewGuest', {
        is: true,
        then: schema => schema.required(CONSENT_MESSAGE).oneOf([true], CONSENT_MESSAGE),
        otherwise: schema => schema.optional(),
    }),
});

export type IdentifyEventGuestSchema = yup.InferType<typeof identifyEventGuestSchema>;
