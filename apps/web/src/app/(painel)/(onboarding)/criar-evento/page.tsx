'use client';

import { onboardingAccountSchema, onboardingEventSchema } from '@/lib/services/event';
import {
    FormProvider,
    HookFormDatePicker,
    HookFormInput,
    HookFormInputPassword,
    HookFormSwitch,
    HookFormTextArea,
    HookFormUpload,
} from '@/shared/components/hookForm';
import { Button, LoadingScreen } from '@/shared/components/ui';
import ThemeToggleButton from '@/shared/components/ui/themeToggleButton';
import { useAlert, useClientRouter } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { EventStatusEnum, UserTypeEnum } from '@/shared/types/dtos';
import { handleClientError } from '@/shared/utils';
import { cn } from '@/shared/utils/helpers/cn';
import { yupResolver } from '@hookform/resolvers/yup';
import { endOfDay, startOfDay } from 'date-fns';
import dayjs from 'dayjs';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { GuestPreview } from './(components)/GuestPreview';
import { PaymentStep } from './(components)/PaymentStep';
import { ReadyStep } from './(components)/ReadyStep';
import { StepIndicator } from './(components)/StepIndicator';
import { useOnboardingEvent } from './(hooks)/useOnboardingEvent';
import { slugify } from './(utils)/slug';

type StepKey = 'event' | 'customize' | 'account' | 'review' | 'payment' | 'ready';

const STEP_LABELS: Record<StepKey, string> = {
    event: 'Evento',
    customize: 'Personalizar',
    account: 'Conta',
    review: 'Revisão',
    payment: 'Pagamento',
    ready: 'Pronto',
};

const CREATED_EVENT_PARAM = 'evento';

function formatLongDate(value?: string) {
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
    const { currentDomain } = useClientRouter();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isSlugAvailable, createEventMutation, useCreatedEvent } = useOnboardingEvent();

    const [createdEventId, setCreatedEventId] = useState(searchParams.get(CREATED_EVENT_PARAM) ?? undefined);
    const {
        data: createdEvent,
        error: createdEventError,
        refetch: refetchCreatedEvent,
        isFetching: isFetchingCreatedEvent,
    } = useCreatedEvent(isAuthenticated ? createdEventId : undefined);

    const [needsAccount, setNeedsAccount] = useState<boolean>();
    const [stepKey, setStepKey] = useState<StepKey>('event');
    const [isCheckingSlug, setIsCheckingSlug] = useState(false);
    const [isAuthenticating, setIsAuthenticating] = useState(false);
    const slugEditedByUser = useRef(false);

    const isAdmin = user?.type === UserTypeEnum.ADMIN;

    useEffect(() => {
        initializeAuth();
    }, [initializeAuth]);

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

        setStepKey(createdEvent.status === EventStatusEnum.PENDING_PAYMENT ? 'payment' : 'ready');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [createdEvent?.id, createdEvent?.status]); // eslint-disable-line react-hooks/exhaustive-deps

    const steps = useMemo<StepKey[]>(
        () =>
            needsAccount
                ? ['event', 'customize', 'account', 'review', 'payment', 'ready']
                : ['event', 'customize', 'review', 'payment', 'ready'],
        [needsAccount],
    );
    const currentIndex = Math.max(steps.indexOf(stepKey), 0);

    const eventForm = useForm({
        resolver: yupResolver(onboardingEventSchema),
        defaultValues: { name: '', slug: '', description: '', isForTesting: false },
    });

    const accountForm = useForm({
        resolver: yupResolver(onboardingAccountSchema),
        defaultValues: { hasAccount: false, name: '', email: '', password: '' },
    });

    const [name, slug, description, image, date, isForTesting] = useWatch({
        control: eventForm.control,
        name: ['name', 'slug', 'description', 'image', 'date', 'isForTesting'],
    });
    const hasAccount = useWatch({ control: accountForm.control, name: 'hasAccount' });

    const displayDomain = currentDomain.replace(/^https?:\/\//, '');

    const goTo = (key: StepKey) => {
        setStepKey(key);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const goBack = () => goTo(steps[currentIndex - 1]);
    const goNext = () => goTo(steps[currentIndex + 1]);

    const handleEventNext = async () => {
        const isValid = await eventForm.trigger(['name', 'date', 'slug']);
        if (!isValid) return;

        setIsCheckingSlug(true);
        try {
            const available = await isSlugAvailable(eventForm.getValues('slug'));

            if (!available) {
                eventForm.setError('slug', { message: 'Este link já está em uso. Tente outro.' });
                return;
            }

            goNext();
        } catch (error) {
            errorAlert(handleClientError(error));
        } finally {
            setIsCheckingSlug(false);
        }
    };

    const handleCustomizeNext = async () => {
        const isValid = await eventForm.trigger(['description', 'image']);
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

    const handleCreateEvent = () => {
        const values = eventForm.getValues();
        const eventDate = new Date(values.date);

        createEventMutation.mutate(
            {
                name: values.name.trim(),
                slug: values.slug,
                description: values.description?.trim() || undefined,
                startAt: startOfDay(eventDate),
                endAt: endOfDay(eventDate),
                image: values.image?.[0]?.originFileObj,
                ...(isAdmin && { isForTesting: Boolean(values.isForTesting) }),
            },
            {
                onSuccess: ({ data: event }) => {
                    setCreatedEventId(event.id);
                    router.replace(`/criar-evento?${CREATED_EVENT_PARAM}=${event.id}`, { scroll: false });
                },
                onError: error => errorAlert(handleClientError(error)),
            },
        );
    };

    const isLoadingCreatedEvent = Boolean(createdEventId) && !createdEvent && !createdEventError;

    if (!isInitialized || needsAccount === undefined || isLoadingCreatedEvent) {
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
                    isReady ? 'max-w-4xl' : 'lg:grid-cols-[minmax(0,1fr)_300px]',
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
                        {stepKey === 'payment' && createdEvent && (
                            <PaymentStep
                                event={createdEvent}
                                isCheckingStatus={isFetchingCreatedEvent}
                                onCheckStatus={() => refetchCreatedEvent()}
                            />
                        )}

                        {stepKey === 'event' && (
                            <FormProvider {...eventForm}>
                                <StepHeader
                                    title="Vamos começar pelo seu evento"
                                    subtitle="Dá para mudar tudo depois, no painel."
                                />
                                <div className="flex flex-col gap-4">
                                    <HookFormInput
                                        name="name"
                                        label="Nome do evento"
                                        placeholder="Ex.: Casamento Ana & João"
                                        autoComplete="off"
                                        required
                                        onChange={e => {
                                            if (!slugEditedByUser.current) {
                                                eventForm.setValue('slug', slugify(e.target.value));
                                            }
                                        }}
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
                                    <div className="flex flex-col gap-1">
                                        <HookFormInput
                                            name="slug"
                                            label="Link do evento"
                                            placeholder="ana-e-joao"
                                            autoComplete="off"
                                            required
                                            onChange={e => {
                                                slugEditedByUser.current = true;
                                                eventForm.setValue(
                                                    'slug',
                                                    e.target.value.toLowerCase().replace(/\s+/g, '-'),
                                                );
                                            }}
                                        />
                                        <p className="break-all text-xs text-gray-500 dark:text-white/50">
                                            Os convidados vão acessar{' '}
                                            <span className="font-medium text-champagne-dark dark:text-soft-gold">
                                                {displayDomain}/evento/{slug || 'seu-evento'}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                                <StepActions>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        loading={isCheckingSlug}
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
                                    subtitle="É isso que o convidado vê ao escanear o QR code. Esta etapa é opcional."
                                />
                                <div className="lg:hidden">
                                    <GuestPreview name={name} description={description} image={image} />
                                </div>
                                <div className="flex flex-col gap-4">
                                    <HookFormUpload name="image" label="Foto de capa" />
                                    <HookFormTextArea
                                        name="description"
                                        label="Mensagem de boas-vindas"
                                        rows={3}
                                        maxLength={280}
                                        showCount
                                    />
                                </div>
                                <StepActions onBack={goBack}>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        onClick={handleCustomizeNext}
                                    >
                                        Continuar
                                    </Button>
                                    {!description && !image?.length && (
                                        <Button
                                            className="w-full border-none shadow-none sm:w-auto"
                                            onClick={goNext}
                                        >
                                            Pular por enquanto
                                        </Button>
                                    )}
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
                                    title={isForTesting ? 'Tudo certo?' : 'Tudo certo? Falta só o pagamento'}
                                    subtitle="Confira os dados antes de continuar."
                                />
                                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-snow-white p-4 text-sm dark:bg-matte-black">
                                    <dt className="text-gray-500 dark:text-white/50">Evento</dt>
                                    <dd className="font-medium text-matte-black break-words dark:text-snow-white">
                                        {name}
                                    </dd>
                                    <dt className="text-gray-500 dark:text-white/50">Data</dt>
                                    <dd className="font-medium text-matte-black first-letter:uppercase dark:text-snow-white">
                                        {formatLongDate(date)}
                                    </dd>
                                    <dt className="text-gray-500 dark:text-white/50">Link</dt>
                                    <dd className="font-medium text-matte-black break-all dark:text-snow-white">
                                        {displayDomain}/evento/{slug}
                                    </dd>
                                </dl>
                                <button
                                    type="button"
                                    onClick={() => goTo('event')}
                                    className="-mt-3 self-start text-sm font-medium text-champagne-dark hover:underline dark:text-soft-gold"
                                >
                                    Editar dados
                                </button>

                                {!isForTesting && (
                                    <div className="rounded-xl border border-soft-gold/40 bg-champagne/40 p-4 dark:border-soft-gold-dark/40 dark:bg-soft-gold-dark/10">
                                        <p className="font-semibold text-matte-black dark:text-snow-white">
                                            Plano Evento
                                        </p>
                                        <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-gray-700 dark:text-white/70">
                                            <li>Convidados enviam fotos sem baixar app nem criar conta</li>
                                            <li>Fotos ao vivo no telão da festa</li>
                                            <li>Álbum online e download das fotos</li>
                                        </ul>
                                        <p className="mt-3 text-xs text-gray-500 dark:text-white/50">
                                            Pagamento único, sem mensalidade. O valor aparece na página segura
                                            da Stripe.
                                        </p>
                                    </div>
                                )}

                                {isAdmin && (
                                    <HookFormSwitch
                                        name="isForTesting"
                                        label="Evento de teste (sem pagamento)"
                                    />
                                )}

                                <StepActions onBack={goBack}>
                                    <Button
                                        type="primary"
                                        className="w-full sm:w-auto sm:px-10"
                                        loading={createEventMutation.isPending}
                                        onClick={handleCreateEvent}
                                    >
                                        {isForTesting ? 'Criar evento' : 'Ir para o pagamento'}
                                    </Button>
                                </StepActions>
                            </FormProvider>
                        )}
                    </div>
                </section>

                <aside className={cn('hidden', !isReady && 'lg:block')}>
                    <div className="sticky top-10">
                        <GuestPreview name={name} description={description} image={image} />
                    </div>
                </aside>
            </main>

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
