import * as yup from 'yup';

const optionalNumber = yup
    .number()
    .transform(value => (Number.isNaN(value) ? null : value))
    .nullable()
    .optional();

export const couponRequestSchema = yup.object({
    code: yup
        .string()
        .trim()
        .required('Informe o código do cupom')
        .matches(/^[A-Za-z0-9_-]{3,30}$/, 'Use de 3 a 30 caracteres: letras, números, "-" ou "_"'),
    discountAmount: yup
        .number()
        .typeError('Informe o valor do desconto')
        .required('Informe o valor do desconto')
        .moreThan(0, 'O desconto deve ser maior que zero'),
    expiresAt: yup.string().nullable().optional(),
    maxUses: optionalNumber.integer('Use um número inteiro').min(1, 'O limite de usos deve ser maior que zero'),
    allowMultipleUsesPerUser: yup.boolean().optional(),
    enabled: yup.boolean().optional(),
});

export type CouponSchema = yup.InferType<typeof couponRequestSchema>;
