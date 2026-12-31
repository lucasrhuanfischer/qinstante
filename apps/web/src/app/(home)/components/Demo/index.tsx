'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { cn } from '@/shared/utils/helpers/cn';
import { Scene, SceneName } from '../Scene';
import styles from './demo.module.css';

const STEP_DURATION_MS = 4000;
const INITIAL_LIKES = 12;

const STEPS = [
    'Escaneou o QR code',
    'Escolheu um desafio',
    'A foto foi ao telão',
    'Os convidados curtiram',
    'Subiu no ranking',
];

const TV_FRAMES: { scene: SceneName; caption: string }[] = [
    { scene: 'couple', caption: '“Uma noite mais do que especial”' },
    { scene: 'selfie', caption: '“Melhor mesa da festa”' },
    { scene: 'toast', caption: '“Viva os noivos!”' },
];

const RANKING_BELOW = [
    { name: '2º Rafa', points: 7, overtaken: true },
    { name: '3º Tia Cida', points: 6, overtaken: true },
    { name: '4º Léo', points: 4, overtaken: false },
];

const PHOTO_STEP = 2;

export function Demo() {
    const { trackOnce } = useTrackInteraction();
    const stageRef = useRef<HTMLDivElement>(null);
    const [step, setStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isVisible, setIsVisible] = useState(false);
    const [extraLikes, setExtraLikes] = useState(0);

    const isRunning = isPlaying && isVisible;
    const tvFrame = Math.min(step, TV_FRAMES.length - 1);

    const goTo = useCallback((nextStep: number) => {
        setStep(nextStep % STEPS.length);
        setExtraLikes(0);
    }, []);

    useEffect(() => {
        setIsPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
        if (stageRef.current) observer.observe(stageRef.current);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isRunning) return;
        const timer = setTimeout(() => goTo(step + 1), STEP_DURATION_MS);
        return () => clearTimeout(timer);
    }, [isRunning, step, goTo]);

    const trackInteraction = () =>
        trackOnce(SiteInteractionTypeEnum.DEMO_INTERACTION, SiteInteractionSourceEnum.DEMO);

    const handleStepClick = (nextStep: number) => {
        trackInteraction();
        goTo(nextStep);
    };

    const screen = (index: number) => cn(styles.screen, step === index && styles.active);

    return (
        <section
            id="demonstracao"
            className="relative -mt-18 scroll-mt-20 px-4 pb-14 sm:px-6 md:-mt-24 md:pb-24"
        >
            <div className="mx-auto grid max-w-6xl items-center gap-7 rounded-3xl bg-white p-5 shadow-2xl dark:bg-matte-black-contrast sm:p-8 lg:grid-cols-[4fr_8fr] lg:gap-14 lg:p-11">
                <div>
                    <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[40px]">
                        Do celular do convidado para o telão
                    </h2>
                    <p className="mt-4 text-[17px] text-gray-600 dark:text-white/70">
                        Veja o que acontece quando alguém escaneia o QR code da mesa. O telão é opcional: sem
                        ele, todos veem as fotos no próprio celular.
                    </p>
                </div>

                <div>
                    <div
                        ref={stageRef}
                        className={styles.stage}
                        role="group"
                        aria-label="Demonstração animada: celular do convidado e telão da festa"
                    >
                        <div className={styles.tv}>
                            <div className={styles.tvScreen}>
                                {TV_FRAMES.map(({ scene }, index) => (
                                    <div
                                        key={scene}
                                        className={cn(
                                            styles.frame,
                                            tvFrame === index && styles.active,
                                            step === PHOTO_STEP && index === PHOTO_STEP && styles.drop,
                                        )}
                                    >
                                        <Scene name={scene} />
                                    </div>
                                ))}
                                <p className={styles.caption}>{TV_FRAMES[tvFrame].caption}</p>
                            </div>
                        </div>

                        <div className={styles.phone}>
                            <div className={styles.phoneScreen}>
                                <div className={cn(screen(0), styles.scan)}>
                                    <div className={styles.qr}>
                                        <Image
                                            src="/images/home/scenes/qr-code.svg"
                                            alt=""
                                            width={210}
                                            height={210}
                                            unoptimized
                                        />
                                        Compartilhe suas fotos
                                    </div>
                                    <div className={styles.aim} />
                                    <div className={styles.link}>Abrir o evento</div>
                                </div>

                                <div className={screen(1)}>
                                    <div className={styles.cover}>
                                        <Scene name="couple" />
                                        <b>Ana &amp; João</b>
                                    </div>
                                    <div className={cn(styles.box, styles.position)}>
                                        <i>4º</i>
                                        <span>Você está em 4º lugar</span>
                                    </div>
                                    <div className={styles.box}>
                                        <p className={styles.challenge}>
                                            Tire uma foto brindando com os noivos
                                        </p>
                                        <p className={styles.challenge}>Tire uma foto dançando na pista</p>
                                    </div>
                                    <div className={styles.dock}>
                                        <button
                                            type="button"
                                            className={styles.shot}
                                            onClick={() => handleStepClick(PHOTO_STEP)}
                                        >
                                            Tirar foto
                                        </button>
                                    </div>
                                </div>

                                <div className={cn(screen(2), styles.photo)}>
                                    <Scene name="toast" />
                                    <div className={styles.flash} />
                                    <p className={styles.done}>Desafio cumprido! +1 ponto</p>
                                </div>

                                <div className={cn(screen(3), styles.photo)}>
                                    <Scene name="toast" />
                                    <span className={styles.heart}>♥</span>
                                    <span className={styles.heart}>♥</span>
                                    <span className={styles.heart}>♥</span>
                                    <button
                                        type="button"
                                        className={styles.likes}
                                        onClick={() => {
                                            trackInteraction();
                                            setExtraLikes(likes => likes + 1);
                                        }}
                                    >
                                        <span>♥</span> {INITIAL_LIKES + extraLikes} curtidas
                                    </button>
                                </div>

                                <div className={cn(screen(4), styles.ranking)}>
                                    <p className={styles.rankingTitle}>Ranking da festa</p>
                                    <p className={styles.prize}>O vencedor leva uma garrafa de espumante!</p>
                                    <div className={cn(styles.row, styles.me)}>
                                        <span>1º Você</span>
                                        <span>8 pts</span>
                                    </div>
                                    {RANKING_BELOW.map(({ name, points, overtaken }) => (
                                        <div
                                            key={name}
                                            className={cn(styles.row, overtaken && styles.overtaken)}
                                        >
                                            <span>{name}</span>
                                            <span>{points} pts</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex items-stretch gap-1.5">
                        <button
                            type="button"
                            aria-label={isPlaying ? 'Pausar a demonstração' : 'Reproduzir a demonstração'}
                            onClick={() => {
                                trackInteraction();
                                setIsPlaying(playing => !playing);
                            }}
                            className="grid size-11 shrink-0 place-items-center rounded-full bg-matte-black text-snow-white dark:bg-snow-white dark:text-matte-black"
                        >
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path d={isPlaying ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M6 3l15 9-15 9z'} />
                            </svg>
                        </button>
                        {STEPS.map((label, index) => (
                            <button
                                key={label}
                                type="button"
                                aria-current={step === index ? 'step' : undefined}
                                onClick={() => handleStepClick(index)}
                                className={cn(
                                    'min-h-13 flex-1 pt-1 text-left text-[13px] font-semibold leading-tight',
                                    step === index ? '' : 'text-gray-600 dark:text-white/60',
                                )}
                            >
                                <span className={styles.track}>
                                    <span
                                        key={`${index}-${step === index}`}
                                        className={cn(
                                            styles.progress,
                                            index <= step && styles.filled,
                                            index === step && isRunning && styles.running,
                                        )}
                                    />
                                </span>
                                <span className="max-sm:sr-only">{label}</span>
                            </button>
                        ))}
                    </div>
                    <p aria-hidden="true" className="mt-1 font-semibold sm:hidden">
                        {STEPS[step]}
                    </p>
                </div>
            </div>
        </section>
    );
}
