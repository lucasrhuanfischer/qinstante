import * as yup from 'yup';

export const identifyEventGuestSchema = yup.object({
    name: yup
        .string()
        .trim()
        .required('Informe seu nome com 2 a 60 letras.')
        .min(2, 'Informe seu nome com 2 a 60 letras.')
        .max(60, 'Informe seu nome com 2 a 60 letras.'),
    phone: yup
        .string()
        .required('Informe um telefone com DDD, como (11) 98888-7777.')
        .test('phone-digits', 'Informe um telefone com DDD, como (11) 98888-7777.', value =>
            /^\d{10,11}$/.test((value ?? '').replace(/\D/g, '')),
        ),
    acceptedTerms: yup
        .boolean()
        .required('Para participar, marque que você concorda com o uso do seu telefone.')
        .oneOf([true], 'Para participar, marque que você concorda com o uso do seu telefone.'),
});

export type IdentifyEventGuestSchema = yup.InferType<typeof identifyEventGuestSchema>;
