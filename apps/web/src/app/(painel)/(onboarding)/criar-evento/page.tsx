'use client';

import { onboardingAccountSchema, onboardingEventSchema } from '@/lib/services/event';
import {
    FormProvider,
    HookFormDatePicker,
    HookFormCheckbox,
    HookFormInput,
    HookFormInputPassword,
    HookFormRadioChips,
    HookFormSwitch,
    HookFormTextArea,
    HookFormUpload,
} from '@/shared/components/hookForm';
import { Button, DiscountedPrice, LoadingScreen } from '@/shared/components/ui';
import ThemeToggleButton from '@/shared/components/ui/themeToggleButton';
import {
    EVENT_TYPE_OPTIONS,
    EVENT_TYPE_PARAM,
    eventTypeFromSlug,
    findEventTypeOption,
} from '@/shared/consts/eventType';
import { PRIVACY_PATH, TERMS_PATH, TERMS_VERSION } from '@/shared/consts/legal';
import { useAlert } from '@/shared/hooks';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { useAuth } from '@/shared/store/useAuth';
import { EventStatusEnum, EventTypeEnum, UserTypeEnum } from '@/shared/types/dtos';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { CouponValidationDTO } from '@/shared/types/dtos/billing/coupon';
import { formatPrice, handleClientError } from '@/shared/utils';
import { cn } from '@/shared/utils/helpers/cn';
import { yupResolver } from '@hookform/resolvers/yup';
import { endOfDay, startOfDay } from 'date-fns';
import dayjs from 'dayjs';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { CouponField } from './(components)/CouponField';
import { GuestPreview } from './(components)/GuestPreview';
import { PaymentWaitingModal } from './(components)/PaymentWaitingModal';
import { ReadyStep } from './(components)/ReadyStep';
import { StepIndicator } from './(components)/StepIndicator';
import { useOnboardingEvent } from './(hooks)/useOnboardingEvent';
import { baseSlugFromName, withRandomSuffix } from './(utils)/slug';

type StepKey = 'event' | 'customize' | 'account' | 'review' | 'ready';

const STEP_LABELS: Record<StepKey, string> = {
    event: 'Evento',
    customize: 'Personalizar',
    account: 'Conta',
    review: 'Pagamento',
    ready: 'Pronto',
};

const STEP_SOURCES: Partial<Record<StepKey, SiteInteractionSourceEnum>> = {
    event: SiteInteractionSourceEnum.STEP_EVENT,
    customize: SiteInteractionSourceEnum.STEP_CUSTOMIZE,
    account: SiteInteractionSourceEnum.STEP_ACCOUNT,
    review: SiteInteractionSourceEnum.STEP_REVIEW,
};

const CREATED_EVENT_PARAM = 'evento';
const SLUG_ATTEMPTS = 4;

function formatLongDate(value?: string | Date) {
    if (!value) return '';
    return new Date(value).toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function StepHeader({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold text-matte-black dark:text-snow-white sm:text-3xl">
                {title}
            </h1>
            {subtitle && <p className="text-sm text-gray-600 dark:text-white/60 sm:text-base">{subtitle}</p>}
        </div>
    );
}

function StepActions({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
    return (
        <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {onBack ? (
                <Button type="secondary" className="w-full sm:w-auto" onClick={onBack}>
                    Voltar
                </Button>
            ) : (
                <span />
            )}
            <div className="flex flex-col gap-3 sm:flex-row-reverse">{children}</div>
        </div>
    );
}

function openPendingPaymentWindow() {
    const paymentWindow = window.open('', '_blank');

    paymentWindow?.document.write(
        '<p style="font-family:sans-serif;text-align:center;margin-top:40vh">Abrindo o pagamento seguro…</p>',
    );

    return paymentWindow;
}

function CreateEventOnboarding() {
    const [initializeAuth, isInitialized, isAuthenticated, user, signIn, signUp] = useAuth(state => [
        state.initializeAuth,
        state.isInitialized,
        state.isAuthenticated,
        state.user,
        state.signIn,
        state.signUp,
    ]);
    const { errorAlert } = useAlert();
    const { trackOnce } = useTrackInteraction();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isSlugAvailable, createEventMutation, validateCouponMutation, useCreatedEvent, useEventPlan } =
        useOnboardingEvent();

    const [createdEventId, setCreatedEventId] = useState(searchParams.get(CREATED_EVENT_PARAM) ?? undefined);
    const {
        data: createdEvent,
        error: createdEventError,
        refetch: refetchCreatedEvent,
        isFetching: isFetchingCreatedEvent,
    } = useCreatedEvent(isAuthenticated ? createdEventId : undefined);

    const [needsAccount, setNeedsAccount] = useState<boolean>();
    const [stepKey, setStepKey] = useState<StepKey>('event');
    const [isAuthenticating, setIsAuthenticating] = useState(false);
    const [isPreparingEvent, setIsPreparingEvent] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const paymentWindowRef = useRef<Window | null>(null);
    const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationDTO | null>(null);

    const isAdmin = user?.type === UserTypeEnum.ADMIN;
    const isPendingPayment = createdEvent?.status === EventStatusEnum.PENDING_PAYMENT;
    const paymentUrl = createdEvent?.payment?.paymentUrl;

    const { data: plan } = useEventPlan(isAuthenticated && stepKey === 'review');
    const amountToPay = createdEvent?.payment?.amount ?? appliedCoupon?.finalAmount ?? plan?.price;
    const couponDiscount = plan && amountToPay !== undefined ? plan.price - amountToPay : 0;
    const isFreeWithCoupon = !createdEvent && appliedCoupon?.finalAmount === 0;

    const applyCoupon = async (code: string) => {
        const coupon = await validateCouponMutation.mutateAsync(code);
        setAppliedCoupon(coupon);
        return coupon;
    };

    useEffect(() => {
        initializeAuth();
    }, [initializeAuth]);

    // Quem volta com o evento já criado vem do pagamento ou do painel, não está percorrendo as etapas.
    useEffect(() => {
        const source = STEP_SOURCES[stepKey];
        if (source && !createdEventId) trackOnce(SiteInteractionTypeEnum.ONBOARDING_STEP, source);
    }, [stepKey, createdEventId, trackOnce]);

    useEffect(() => {
        if (isInitialized && needsAccount === undefined) {
            setNeedsAccount(!isAuthenticated);
        }
    }, [isInitialized, isAuthenticated, needsAccount]);

    useEffect(() => {
        if (isInitialized && createdEventId && !isAuthenticated) {
            const returnTo = `/criar-evento?${CREATED_EVENT_PARAM}=${createdEventId}`;
            window.location.href = `/entrar?redirect=${encodeURIComponent(returnTo)}`;
        }
    }, [isInitialized, isAuthenticated, createdEventId]);

    useEffect(() => {
        if (!createdEvent) return;

        if (createdEvent.status === EventStatusEnum.PENDING_PAYMENT) {
            setStepKey('review');
            setIsPaymentModalOpen(true);
            return;
        }

        paymentWindowRef.current?.close();
        paymentWindowRef.current = null;
        setIsPaymentModalOpen(false);
        setStepKey('ready');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [createdEvent?.id, createdEvent?.status]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const paymentWindow = paymentWindowRef.current;

        if (!paymentUrl || !paymentWindow) return;

        if (!paymentWindow.closed) {
            paymentWindow.location.href = paymentUrl;
        }
        paymentWindowRef.current = null;
    }, [paymentUrl]);

    const steps = useMemo<StepKey[]>(
        () =>
            needsAccount
                ? ['event', 'customize', 'account', 'review', 'ready']
                : ['event', 'customize', 'review', 'ready'],
        [needsAccount],
    );
    const currentIndex = Math.max(steps.indexOf(stepKey), 0);

    const eventForm = useForm({
        resolver: yupResolver(onboardingEventSchema),
        defaultValues: {
            type: eventTypeFromSlug(searchParams.get(EVENT_TYPE_PARAM)) ?? EventTypeEnum.WEDDING,
            name: '',
            description: '',
            isForTesting: false,
            acceptedTerms: false,
            challengesEnabled: true,
            challengePrize: '',
            prizeEnabled: false,
        },
    });

    const accountForm = useForm({
        resolver: yupResolver(onboardingAccountSchema),
        defaultValues: { hasAccount: false, name: '', email: '', password: '' },
    });

    const [
        type,
        name,
        image,
        date,
        description,
        isForTesting,
        challengesEnabled,
        challengePrize,
        prizeEnabled,
    ] = useWatch({
        control: eventForm.control,
        name: [
            'type',
            'name',
            'image',
            'date',
            'description',
            'isForTesting',
            'challengesEnabled',
            'challengePrize',
            'prizeEnabled',
        ],
    });
    const chosenPrize = challengesEnabled && prizeEnabled ? challengePrize?.trim() || undefined : undefined;
    const hasAccount = useWatch({ control: accountForm.control, name: 'hasAccount' });

    const eventTypeOption = findEventTypeOption(createdEvent?.type ?? type) ?? EVENT_TYPE_OPTIONS[0];

    const summaryName = name || createdEvent?.name;
    const summaryDate = date || createdEvent?.startAt;

    const goTo = (key: StepKey) => {
        setStepKey(key);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const goBack = () => goTo(steps[currentIndex - 1]);
    const goNext = () => goTo(steps[currentIndex + 1]);

    const handleEventNext = async () => {
        const isValid = await eventForm.trigger(['type', 'name', 'date']);
        if (isValid) goNext();
    };

    const handleCustomizeNext = async () => {
        const isValid = await eventForm.trigger(['description', 'image', 'challengePrize']);
        if (isValid) goNext();
    };

    const handleAccountSubmit = accountForm.handleSubmit(async data => {
        setIsAuthenticating(true);
        try {
            if (!data.hasAccount) {
                await signUp({ name: data.name!.trim(), email: data.email.trim(), password: data.password });
            }

            const { meta } = await signIn({ email: data.email.trim(), password: data.password });

            if (meta?.tokens?.refreshToken) {
                localStorage.setItem('stripe_refresh_token', meta.tokens.refreshToken);
            }

            goTo('review');
        } catch (error) {
            errorAlert(handleClientError(error));
        } finally {
            setIsAuthenticating(false);
        }
    });

    const findAvailableSlug = async (eventName: string) => {
        const baseSlug = baseSlugFromName(eventName);
        let candidate = baseSlug;

        for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
            if (await isSlugAvailable(candidate)) return candidate;
            candidate = withRandomSuffix(baseSlug);
        }

        return candidate;
    };

    const handleCreateEvent = async () => {
        if (isPendingPayment && paymentUrl) {
            window.open(paymentUrl, '_blank');
            setIsPaymentModalOpen(true);
            return;
        }

        const values = eventForm.getValues();

        if (!values.acceptedTerms) {
            eventForm.trigger('acceptedTerms');
            return;
        }

        const willPay = !(isAdmin && values.isForTesting) && !isFreeWithCoupon;

        // O navegador só deixa abrir janela no mesmo clique; o link da Stripe chega depois, então a janela
        // é aberta vazia agora e recebe o endereço quando o evento estiver criado.
        if (willPay) {
            paymentWindowRef.current = openPendingPaymentWindow();
            setIsPaymentModalOpen(true);
        }

        setIsPreparingEvent(true);
        try {
            const eventDate = new Date(values.date);
            const slug = await findAvailableSlug(values.name);

            const { data: event } = await createEventMutation.mutateAsync({
                name: values.name.trim(),
                type: values.type,
                termsVersion: TERMS_VERSION,
                slug,
                description: values.description?.trim() || undefined,
                startAt: startOfDay(eventDate),
                endAt: endOfDay(eventDate),
                image: values.image?.[0]?.originFileObj,
                challengesEnabled: Boolean(values.challengesEnabled),
                challengePrize: chosenPrize,
                ...(isAdmin && { isForTesting: Boolean(values.isForTesting) }),
                ...(appliedCoupon && !values.isForTesting && { couponCode: appliedCoupon.code }),
            });

            setCreatedEventId(event.id);
            router.replace(`/criar-evento?${CREATED_EVENT_PARAM}=${event.id}`, { scroll: false });
        } catch (error) {
            paymentWindowRef.current?.close();
            paymentWindowRef.current = null;
            setIsPaymentModalOpen(false);
            errorAlert(handleClientError(error));
        } finally {
            setIsPreparingEvent(false);
        }
    };

    const isLoadingCreatedEvent = Boolean(createdEventId) && !createdEvent && !createdEventError;

    if (!isInitialized || needsAccount === undefined || (isLoadingCreatedEvent && !isPaymentModalOpen)) {
        return <LoadingScreen />;
    }

    const isReady = stepKey === 'ready' && createdEvent;

    return (
        <div className="min-h-screen bg-snow-white dark:bg-matte-black">
            <header className="flex items-center justify-between border-b border-gray px-4 py-3 dark:border-white/10 sm:px-8">
                <Link href="/" className="font-nanum-brush text-3xl text-matte-black dark:text-snow-white">
                    Qinstante
                </Link>
                <Link
                    href={isAuthenticated ? '/painel' : '/'}
                    className="text-sm font-medium text-gray-600 hover:text-soft-gold dark:text-white/60 dark:hover:text-soft-gold"
                >
                    Sair
                </Link>
            </header>

            <main
                className={cn(
                    'mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 sm:px-8 lg:gap-12 lg:py-10',
                    isReady ? 'max-w-4xl' : 'lg:grid-cols-[minmax(0,1fr)_280px]',
                )}
            >
                <section className="flex min-w-0 flex-col gap-6">
                    <StepIndicator steps={steps.map(key => STEP_LABELS[key])} current={currentIndex} />

                    {createdEventError && (
                        <div className="flex flex-col gap-3 rounded-2xl border border-gray bg-white p-5 dark:border-white/10 dark:bg-matte-black-contrast sm:p-8">
                            <p className="text-matte-black dark:text-snow-white">
                                Não conseguimos carregar o seu evento. Ele continua salvo no seu painel.
                            </p>
                            <Button type="primary" className="w-full sm:w-auto" href="/painel/eventos">
                                Ver meus eventos
                            </Button>
                        </div>
                    )}

                    {isReady && <ReadyStep event={createdEvent} firstName={user?.name?.split(' ')[0]} />}

                    <div
                        className={cn(
                            'flex flex-col gap-6 rounded-2xl border border-gray bg-white p-5 shadow-theme-xs dark:border-white/10 dark:bg-matte-black-contrast sm:p-8',
                            (isReady || createdEventError) && 'hidden',
                        )}
                    >
                        {stepKey === 'event' && (
                            <FormProvider {...eventForm}>
                                <StepHeader
                                    title="Vamos começar pelo seu evento"
                                    subtitle="Dá para mudar tudo depois, no painel."
                                />
                                <div className="flex flex-col gap-4">
                                    <HookFormRadioChips
                                        name="type"
                                        label="O que vocês vão comemorar?"
                                        options={EVENT_TYPE_OPTIONS}
                                        required
                                    />
                                    <HookFormInput
                                        name="name"
                                        label="Nome do evento"
                                        placeholder={eventTypeOption.namePlaceholder}
                                        autoComplete="off"
                                        required
                                    />
                                    <HookFormDatePicker
                                        name="date"
                                        label="Data do evento"
                                        format="DD/MM/YYYY"
                                        inputReadOnly
                                        required
                                        disabledDate={current =>
                                            current && current.isBefore(dayjs().startOf('day'))
                                        }
                                    />
                                </div>
                                <StepActions>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        onClick={handleEventNext}
                                    >
                                        Continuar
                                    </Button>
                                </StepActions>
                            </FormProvider>
                        )}

                        {stepKey === 'customize' && (
                            <FormProvider {...eventForm}>
                                <StepHeader
                                    title="Deixe com a cara de vocês"
                                    subtitle="A foto de capa aparece para o convidado ao escanear o QR code. Esta etapa é opcional."
                                />
                                <div className="lg:hidden">
                                    <GuestPreview
                                        name={name}
                                        image={image}
                                        date={date}
                                        description={description}
                                        challengesEnabled={challengesEnabled}
                                        hasPrize={!!chosenPrize}
                                    />
                                </div>
                                <div className="flex flex-col gap-4">
                                    <HookFormUpload name="image" label="Foto de capa" />
                                    <HookFormTextArea
                                        name="description"
                                        label="Mensagem de boas-vindas"
                                        placeholder="Ex.: Que alegria ter você aqui! Compartilhe as fotos que tirar hoje."
                                        rows={5}
                                        maxLength={280}
                                        className="h-auto min-h-32 resize-none"
                                    />
                                    <div className="flex flex-col gap-1 rounded-lg border border-gray-200 p-3 dark:border-white/15">
                                        <HookFormSwitch
                                            name="challengesEnabled"
                                            label="Desafios e ranking para os convidados"
                                        />
                                        <p className="text-sm text-gray-600 dark:text-white/60">
                                            Os convidados recebem desafios de foto e disputam um ranking durante
                                            a festa. Eles já vêm prontos para o seu tipo de evento, e você pode
                                            mudar depois.
                                        </p>
                                        {challengesEnabled && (
                                            <div className="mt-3 flex flex-col gap-2 border-t border-gray-200 pt-3 dark:border-white/15">
                                                <HookFormSwitch
                                                    name="prizeEnabled"
                                                    label="Valendo prêmio para quem vencer"
                                                />
                                                {prizeEnabled && (
                                                    <HookFormTextArea
                                                        name="challengePrize"
                                                        placeholder={eventTypeOption.prizePlaceholder}
                                                        rows={2}
                                                        maxLength={280}
                                                        className="h-auto min-h-20 resize-none"
                                                    />
                                                )}
                                                <p className="text-xs text-gray-500 dark:text-white/50">
                                                    O prêmio aparece no ranking que os convidados veem. Dá para
                                                    mudar depois, no painel do evento.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <StepActions onBack={goBack}>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        onClick={handleCustomizeNext}
                                    >
                                        Continuar
                                    </Button>
                                </StepActions>
                            </FormProvider>
                        )}

                        {stepKey === 'account' && (
                            <FormProvider {...accountForm}>
                                <form onSubmit={handleAccountSubmit} className="flex flex-col gap-6">
                                    <StepHeader
                                        title={
                                            hasAccount
                                                ? 'Que bom te ver de novo'
                                                : 'Crie sua conta para salvar o evento'
                                        }
                                        subtitle={
                                            hasAccount ? (
                                                <>
                                                    Entre para salvar <b>{name}</b> na sua conta.
                                                </>
                                            ) : (
                                                'É por ela que você acompanha as fotos e baixa o álbum depois.'
                                            )
                                        }
                                    />
                                    <div className="flex flex-col gap-4">
                                        {!hasAccount && (
                                            <HookFormInput
                                                name="name"
                                                label="Seu nome"
                                                autoComplete="name"
                                                required
                                            />
                                        )}
                                        <HookFormInput
                                            name="email"
                                            label="E-mail"
                                            type="email"
                                            autoComplete="email"
                                            required
                                        />
                                        <HookFormInputPassword
                                            name="password"
                                            label="Senha"
                                            autoComplete={hasAccount ? 'current-password' : 'new-password'}
                                            required
                                        />
                                    </div>
                                    <StepActions onBack={goBack}>
                                        <Button
                                            type="primary"
                                            htmlType="submit"
                                            className="w-full sm:w-auto sm:px-10"
                                            loading={isAuthenticating}
                                        >
                                            {hasAccount ? 'Entrar e continuar' : 'Criar conta e continuar'}
                                        </Button>
                                        <Button
                                            className="w-full border-none shadow-none sm:w-auto"
                                            onClick={() => {
                                                accountForm.clearErrors();
                                                accountForm.setValue('hasAccount', !hasAccount);
                                            }}
                                        >
                                            {hasAccount ? 'Não tenho conta' : 'Já tenho conta'}
                                        </Button>
                                    </StepActions>
                                </form>
                            </FormProvider>
                        )}

                        {stepKey === 'review' && (
                            <FormProvider {...eventForm}>
                                <StepHeader
                                    title={
                                        isForTesting || isFreeWithCoupon
                                            ? 'Tudo certo?'
                                            : 'Tudo certo? Falta só o pagamento'
                                    }
                                    subtitle="Confira os dados antes de continuar."
                                />
                                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-snow-white p-4 text-sm dark:bg-matte-black">
                                    <dt className="text-gray-500 dark:text-white/50">Evento</dt>
                                    <dd className="font-medium text-matte-black break-words dark:text-snow-white">
                                        {summaryName}
                                    </dd>
                                    <dt className="text-gray-500 dark:text-white/50">Tipo</dt>
                                    <dd className="font-medium text-matte-black dark:text-snow-white">
                                        {eventTypeOption.label}
                                    </dd>
                                    <dt className="text-gray-500 dark:text-white/50">Data</dt>
                                    <dd className="font-medium text-matte-black first-letter:uppercase dark:text-snow-white">
                                        {formatLongDate(summaryDate)}
                                    </dd>
                                    {!createdEvent && (
                                        <>
                                            <dt className="text-gray-500 dark:text-white/50">Desafios</dt>
                                            <dd className="font-medium text-matte-black dark:text-snow-white">
                                                {challengesEnabled ? 'Ligados' : 'Desligados'}
                                            </dd>
                                            {challengesEnabled && (
                                                <>
                                                    <dt className="text-gray-500 dark:text-white/50">Prêmio</dt>
                                                    <dd className="font-medium text-matte-black break-words dark:text-snow-white">
                                                        {chosenPrize ?? 'Só pela diversão'}
                                                    </dd>
                                                </>
                                            )}
                                        </>
                                    )}
                                </dl>
                                {!createdEvent && (
                                    <button
                                        type="button"
                                        onClick={() => goTo('event')}
                                        className="-mt-3 self-start text-sm font-medium text-champagne-dark hover:underline dark:text-soft-gold"
                                    >
                                        Editar dados
                                    </button>
                                )}

                                {!isForTesting && (
                                    <div className="rounded-xl border border-soft-gold/40 bg-champagne/40 p-4 dark:border-soft-gold-dark/40 dark:bg-soft-gold-dark/10">
                                        <div className="grid grid-cols-[1fr_auto] gap-x-4">
                                            <p className="font-semibold text-matte-black dark:text-snow-white">
                                                Plano Evento
                                            </p>
                                            {plan && (
                                                <DiscountedPrice
                                                    priceInCents={plan.price}
                                                    className="col-start-2 row-start-1 self-start sm:row-span-2 sm:self-center"
                                                    priceClassName="text-2xl sm:text-3xl"
                                                />
                                            )}
                                            <ul className="col-span-2 mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-gray-700 sm:col-span-1 dark:text-white/70">
                                                <li>Convidados enviam fotos sem baixar app nem criar conta</li>
                                                <li>Fotos ao vivo no telão da festa, se você quiser</li>
                                                <li>Álbum online e download das fotos</li>
                                                {Boolean(plan?.accessDays) && (
                                                    <li>
                                                        Fotos disponíveis por {plan?.accessDays} dias depois do
                                                        evento
                                                    </li>
                                                )}
                                            </ul>
                                        </div>
                                        {plan && couponDiscount > 0 && amountToPay !== undefined && (
                                            <dl className="mt-3 flex flex-col gap-1 border-t border-soft-gold/40 pt-3 text-sm dark:border-soft-gold-dark/40">
                                                <div className="flex justify-between gap-2 text-gray-700 dark:text-white/70">
                                                    <dt>
                                                        Cupom{' '}
                                                        {appliedCoupon && (
                                                            <span className="font-mono">
                                                                {appliedCoupon.code}
                                                            </span>
                                                        )}
                                                    </dt>
                                                    <dd>−{formatPrice(couponDiscount / 100)}</dd>
                                                </div>
                                                <div className="flex justify-between gap-2 text-base font-bold text-matte-black dark:text-snow-white">
                                                    <dt>Total</dt>
                                                    <dd className="text-success-600 dark:text-success-400">
                                                        {amountToPay > 0
                                                            ? formatPrice(amountToPay / 100)
                                                            : 'Grátis'}
                                                    </dd>
                                                </div>
                                            </dl>
                                        )}
                                        {plan && !createdEvent && (
                                            <CouponField
                                                appliedCoupon={appliedCoupon}
                                                onApply={applyCoupon}
                                                onRemove={() => setAppliedCoupon(null)}
                                                isApplying={validateCouponMutation.isPending}
                                            />
                                        )}
                                        <p className="mt-3 text-xs text-gray-500 dark:text-white/50">
                                            {isFreeWithCoupon
                                                ? 'Seu cupom cobre o valor do plano: o evento é ativado sem pagamento.'
                                                : 'Pagamento único, sem mensalidade, processado com segurança pela Stripe.'}
                                        </p>
                                    </div>
                                )}

                                {isAdmin && !createdEvent && (
                                    <HookFormSwitch
                                        name="isForTesting"
                                        label="Evento de teste (sem pagamento)"
                                    />
                                )}

                                {!createdEvent && (
                                    <HookFormCheckbox
                                        name="acceptedTerms"
                                        label={
                                            <>
                                                Li e aceito os{' '}
                                                <a
                                                    href={TERMS_PATH}
                                                    target="_blank"
                                                    className="text-soft-gold-dark underline dark:text-soft-gold"
                                                >
                                                    Termos de uso
                                                </a>{' '}
                                                e a{' '}
                                                <a
                                                    href={PRIVACY_PATH}
                                                    target="_blank"
                                                    className="text-soft-gold-dark underline dark:text-soft-gold"
                                                >
                                                    Política de privacidade
                                                </a>
                                                .
                                            </>
                                        }
                                    />
                                )}

                                <StepActions onBack={createdEvent ? undefined : goBack}>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        loading={isPreparingEvent && !isPaymentModalOpen}
                                        onClick={handleCreateEvent}
                                    >
                                        {isForTesting || isFreeWithCoupon
                                            ? 'Criar evento'
                                            : 'Ir para o pagamento'}
                                    </Button>
                                </StepActions>
                            </FormProvider>
                        )}
                    </div>
                </section>

                <aside className={cn('hidden', !isReady && 'lg:block')}>
                    <div className="sticky top-10">
                        <GuestPreview
                            name={summaryName}
                            image={image}
                            date={summaryDate}
                            description={description || createdEvent?.description}
                            challengesEnabled={
                                createdEvent ? createdEvent.challengesEnabled : challengesEnabled
                            }
                            hasPrize={createdEvent ? !!createdEvent.challengePrize : !!chosenPrize}
                        />
                    </div>
                </aside>
            </main>

            <PaymentWaitingModal
                open={isPaymentModalOpen}
                paymentUrl={paymentUrl}
                isCheckingStatus={isFetchingCreatedEvent}
                onCheckStatus={() => refetchCreatedEvent()}
                onClose={() => setIsPaymentModalOpen(false)}
            />

            <div className="fixed bottom-6 right-6 z-50">
                <ThemeToggleButton type="secondary" />
            </div>
        </div>
    );
}

export default function CreateEventOnboardingPage() {
    return (
        <Suspense fallback={<LoadingScreen />}>
            <CreateEventOnboarding />
        </Suspense>
    );
}
