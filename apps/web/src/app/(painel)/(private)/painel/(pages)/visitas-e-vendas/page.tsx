'use client';

import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { RangePicker } from '@/shared/components/form';
import { Box, Button, LoadingScreen, Table, createColumn } from '@/shared/components/ui';
import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import useConversionReport from '@/shared/hooks/useConversionReport';
import {
    ConversionDayDTO,
    InteractionCountDTO,
    SiteInteractionSourceEnum as Source,
    SiteInteractionTypeEnum as Type,
} from '@/shared/types/dtos/analytics';
import { handleClientError } from '@/shared/utils';
import { BarList } from './(components)/BarList';

const PRESETS = [
    { label: 'Hoje', days: 1 },
    { label: '7 dias', days: 7 },
    { label: '30 dias', days: 30 },
];

const SECTIONS = [
    { label: 'Abriram a página inicial', type: Type.PAGE_VIEW, source: Source.HOME },
    { label: 'Demonstração (telas do celular e da TV)', type: Type.SECTION_VIEW, source: Source.DEMO },
    { label: 'Como funciona', type: Type.SECTION_VIEW, source: Source.HOW_IT_WORKS },
    { label: 'Vídeo do Instagram', type: Type.SECTION_VIEW, source: Source.VIDEO },
    { label: 'Perguntas frequentes', type: Type.SECTION_VIEW, source: Source.FAQ },
];

const STEPS = [
    { label: 'Dados do evento', type: Type.ONBOARDING_STEP, source: Source.STEP_EVENT },
    { label: 'Personalizar', type: Type.ONBOARDING_STEP, source: Source.STEP_CUSTOMIZE },
    { label: 'Conta (só para quem não entrou)', type: Type.ONBOARDING_STEP, source: Source.STEP_ACCOUNT },
    { label: 'Pagamento (onde o preço aparece)', type: Type.ONBOARDING_STEP, source: Source.STEP_REVIEW },
];

const CLICKS = [
    { label: 'Criar meu evento', type: Type.CREATE_EVENT_CLICK, source: Source.HERO },
    { label: 'Ver como funciona', type: Type.HOW_IT_WORKS_CLICK, source: Source.HERO },
    { label: 'Cadastre-se', type: Type.SIGN_UP_CLICK, source: Source.HEADER },
    { label: 'Fazer login', type: Type.SIGN_IN_CLICK, source: Source.HEADER },
    { label: 'Abriram uma pergunta', type: Type.FAQ_OPEN, source: Source.FAQ },
];

const columns = [
    createColumn<ConversionDayDTO, 'date'>({
        title: 'Dia',
        key: 'date',
        render: date => dayjs(date).format('DD/MM/YYYY'),
    }),
    createColumn<ConversionDayDTO, 'visits'>({ title: 'Visitas', key: 'visits', align: 'right' }),
    createColumn<ConversionDayDTO, 'createEventSessions'>({
        title: 'Clicaram em criar',
        key: 'createEventSessions',
        align: 'right',
    }),
    createColumn<ConversionDayDTO, 'accounts'>({ title: 'Contas', key: 'accounts', align: 'right' }),
    createColumn<ConversionDayDTO, 'events'>({ title: 'Eventos', key: 'events', align: 'right' }),
    createColumn<ConversionDayDTO, 'unpaidEvents'>({
        title: 'Não pagos',
        key: 'unpaidEvents',
        align: 'right',
    }),
    createColumn<ConversionDayDTO, 'paidEvents'>({ title: 'Pagos', key: 'paidEvents', align: 'right' }),
];

function lastDays(days: number): [Date, Date] {
    return [
        dayjs()
            .subtract(days - 1, 'day')
            .startOf('day')
            .toDate(),
        dayjs().startOf('day').toDate(),
    ];
}

// A API recorta os dias no horário de Brasília; ao meio-dia a data é a mesma lá e no fuso do navegador.
function toReportDate(date: Date) {
    return dayjs(date).startOf('day').hour(12).toISOString();
}

function percentOf(value: number, total: number, label: string) {
    return total > 0 ? `${Math.round((value / total) * 100)}% ${label}` : undefined;
}

function toBars(points: typeof SECTIONS, interactions: InteractionCountDTO[]) {
    return points.map(({ label, type, source }) => ({
        label,
        value: interactions.find(item => item.type === type && item.source === source)?.sessions ?? 0,
    }));
}

export default function VisitsAndSalesPage() {
    const [range, setRange] = useState<[Date, Date]>(() => lastDays(30));

    const period = useMemo(
        () => ({ startDate: toReportDate(range[0]), endDate: toReportDate(range[1]) }),
        [range],
    );
    const { data: report, error } = useConversionReport(period);

    const isPresetActive = (days: number) => {
        const [start, end] = lastDays(days);
        return dayjs(range[0]).isSame(start, 'day') && dayjs(range[1]).isSame(end, 'day');
    };

    return (
        <Box className="bg-snow-white dark:bg-matte-black-contrast">
            <PageBreadcrumb pageTitle="Visitas e vendas" />

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="w-full sm:max-w-xs">
                        <RangePicker
                            label="Período"
                            value={range}
                            onChange={dates => {
                                if (dates?.[0] && dates?.[1]) {
                                    setRange([dates[0].toDate(), dates[1].toDate()]);
                                }
                            }}
                        />
                    </div>
                    <div className="flex gap-2">
                        {PRESETS.map(({ label, days }) => (
                            <Button
                                key={days}
                                type={isPresetActive(days) ? 'primary' : 'secondary'}
                                aria-pressed={isPresetActive(days)}
                                onClick={() => setRange(lastDays(days))}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                </div>

                {error && (
                    <p role="alert" className="text-error-600 dark:text-error-400">
                        {handleClientError(error)}
                    </p>
                )}

                {!report && !error && <LoadingScreen />}

                {report && !error && (
                    <>
                        <BarList
                            title="Da visita ao pagamento"
                            description="Contas e eventos incluem quem entrou por qualquer caminho, não só pela página inicial."
                            items={[
                                { label: 'Visitaram a página inicial', value: report.totals.visits },
                                {
                                    label: 'Clicaram em criar evento',
                                    value: report.totals.createEventSessions,
                                    detail: percentOf(
                                        report.totals.createEventSessions,
                                        report.totals.visits,
                                        'das visitas',
                                    ),
                                },
                                { label: 'Criaram conta', value: report.totals.accounts },
                                { label: 'Eventos criados', value: report.totals.events },
                                {
                                    label: 'Eventos não pagos',
                                    value: report.totals.unpaidEvents,
                                    detail: percentOf(
                                        report.totals.unpaidEvents,
                                        report.totals.events,
                                        'dos eventos',
                                    ),
                                },
                                {
                                    label: 'Eventos pagos',
                                    value: report.totals.paidEvents,
                                    detail: percentOf(
                                        report.totals.paidEvents,
                                        report.totals.events,
                                        'dos eventos',
                                    ),
                                },
                                {
                                    label: 'Eventos grátis (cupom de valor total)',
                                    value: report.totals.freeEvents,
                                },
                            ]}
                        />

                        <div className="grid gap-6 xl:grid-cols-3">
                            <BarList
                                title="Até onde rolam a página"
                                description="Quantas visitas chegaram a cada seção."
                                items={toBars(SECTIONS, report.interactions)}
                            />
                            <BarList
                                title="Etapas para criar o evento"
                                description="Onde desistem depois de começar. Inclui quem começa pelo painel."
                                items={toBars(STEPS, report.interactions)}
                            />
                            <BarList
                                title="Botões clicados"
                                description="Cada visita conta uma vez por botão."
                                items={toBars(CLICKS, report.interactions)}
                            />
                        </div>

                        <section className="flex flex-col gap-3">
                            <div>
                                <h2 className="text-lg font-semibold text-matte-black dark:text-snow-white">
                                    Por dia
                                </h2>
                                <p className="mt-1 text-sm text-gray-600 dark:text-white/60">
                                    Pagos e não pagos aparecem no dia em que o evento foi criado.
                                </p>
                            </div>
                            <Table<ConversionDayDTO>
                                bordered
                                rowKey="date"
                                columns={columns}
                                dataSource={report.days}
                                scroll={{ x: 'max-content' }}
                                pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
                                locale={{ emptyText: 'Nenhum movimento neste período.' }}
                            />
                        </section>
                    </>
                )}
            </div>
        </Box>
    );
}
