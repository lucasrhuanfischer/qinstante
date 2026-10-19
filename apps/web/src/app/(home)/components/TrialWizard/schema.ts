import * as yup from 'yup';

export const emailStepSchema = yup.object({
    email: yup.string().email('E-mail inválido').required('E-mail é obrigatório'),
});

export type EmailStepValues = yup.InferType<typeof emailStepSchema>;

/** Duração máxima de um evento de teste (free trial). */
export const TRIAL_MAX_RANGE_DAYS = 7;

export const eventStepSchema = yup.object({
    eventName: yup.string().required('Nome do evento é obrigatório'),
    dates: yup
        .tuple([yup.date().required(), yup.date().required()])
        .required('Informe o período do evento')
        .test(
            'max-trial-range',
            `O evento de teste pode durar no máximo ${TRIAL_MAX_RANGE_DAYS} dias.`,
            value => {
                const [start, end] = value ?? [];
                if (!start || !end) return true; // "required" cuida dos vazios

                const startDay = new Date(start);
                startDay.setHours(0, 0, 0, 0);
                const endDay = new Date(end);
                endDay.setHours(0, 0, 0, 0);

                const diffDays = (endDay.getTime() - startDay.getTime()) / (1000 * 60 * 60 * 24);
                return diffDays <= TRIAL_MAX_RANGE_DAYS;
            },
        ),
});

export type EventStepValues = yup.InferType<typeof eventStepSchema>;
