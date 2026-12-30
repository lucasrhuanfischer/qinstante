'use client';

import { useState } from 'react';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { cn } from '@/shared/utils/helpers/cn';
import { Scene, SceneName } from './Scene';

const PHOTOS: { scene: SceneName; description: string; likes: number }[] = [
    { scene: 'couple', description: 'foto dos noivos', likes: 14 },
    { scene: 'selfie', description: 'selfie dos convidados', likes: 11 },
    { scene: 'dance-floor', description: 'foto da pista', likes: 17 },
    { scene: 'toast', description: 'foto do brinde', likes: 8 },
    { scene: 'flowers', description: 'foto das flores', likes: 12 },
    { scene: 'cake', description: 'foto do bolo', likes: 6 },
];

const CHALLENGES = [
    'Tire uma foto brindando com os noivos',
    'Tire uma foto dançando na pista',
    'Tire uma foto com alguém que você não conhece',
];

const YOU = 'Você';
const YOUR_INITIAL_POINTS = 5;

const OPPONENTS = [
    { name: 'Rafa', points: 7 },
    { name: 'Tia Cida', points: 6 },
    { name: 'Léo', points: 4 },
];

function toggle(items: string[], item: string) {
    return items.includes(item) ? items.filter(current => current !== item) : [...items, item];
}

export function FeaturesSection() {
    const { trackOnce } = useTrackInteraction();
    const [likedPhotos, setLikedPhotos] = useState<string[]>([]);
    const [doneChallenges, setDoneChallenges] = useState<string[]>([]);

    const trackInteraction = () =>
        trackOnce(SiteInteractionTypeEnum.GALLERY_INTERACTION, SiteInteractionSourceEnum.FEATURES);

    const likesOf = ({ scene, likes }: (typeof PHOTOS)[number]) =>
        likes + (likedPhotos.includes(scene) ? 1 : 0);

    // Em empate, quem está jogando aparece na frente: a posição sobe já no primeiro desafio cumprido.
    const ranking = [{ name: YOU, points: YOUR_INITIAL_POINTS + doneChallenges.length }, ...OPPONENTS].sort(
        (a, b) => b.points - a.points,
    );

    return (
        <section
            id="recursos"
            className="scroll-mt-16 bg-matte-black px-4 py-14 text-snow-white dark:bg-matte-black-contrast sm:px-6 md:py-24"
        >
            <div className="mx-auto max-w-6xl">
                <h2 className="max-w-3xl font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                    Curtidas, desafios e um ranking para animar a festa
                </h2>
                <p className="mt-4 max-w-2xl text-[17px] text-white/75">
                    Os convidados curtem as fotos uns dos outros e somam pontos a cada desafio cumprido. Toque
                    para ver como é.
                </p>

                <div className="mt-8 grid gap-7 lg:grid-cols-[7fr_5fr] lg:gap-10">
                    <div>
                        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {PHOTOS.map(photo => {
                                const isLiked = likedPhotos.includes(photo.scene);

                                return (
                                    <li
                                        key={photo.scene}
                                        className="relative aspect-square overflow-hidden rounded-xl"
                                    >
                                        <Scene name={photo.scene} />
                                        <button
                                            type="button"
                                            aria-pressed={isLiked}
                                            aria-label={`Curtir ${photo.description}, ${likesOf(photo)} curtidas`}
                                            onClick={() => {
                                                trackInteraction();
                                                setLikedPhotos(photos => toggle(photos, photo.scene));
                                            }}
                                            className="absolute bottom-1.5 left-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-black/70 px-3.5 text-sm font-bold text-white"
                                        >
                                            <span className={cn('text-lg', isLiked && 'text-[#ff6b70]')}>
                                                ♥
                                            </span>
                                            {likesOf(photo)}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        <p aria-live="polite" className="mt-3 text-sm text-white/75">
                            A foto mais curtida tem {Math.max(...PHOTOS.map(likesOf))} curtidas.
                            {likedPhotos.length > 0 &&
                                ` Você curtiu ${likedPhotos.length} ${likedPhotos.length > 1 ? 'fotos' : 'foto'}.`}
                        </p>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div className="rounded-2xl bg-white/10 p-5">
                            <h3 className="mb-2 text-lg font-bold">Seus desafios</h3>
                            {CHALLENGES.map(challenge => {
                                const isDone = doneChallenges.includes(challenge);

                                return (
                                    <button
                                        key={challenge}
                                        type="button"
                                        aria-pressed={isDone}
                                        onClick={() => {
                                            trackInteraction();
                                            setDoneChallenges(challenges => toggle(challenges, challenge));
                                        }}
                                        className={cn(
                                            'flex min-h-13 w-full items-center gap-3 border-t border-white/15 text-left text-[15px] font-medium',
                                            isDone && 'text-white/65 line-through',
                                        )}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'grid size-6 shrink-0 place-items-center rounded-full border-2 border-soft-gold text-sm font-bold text-matte-black',
                                                isDone && 'bg-soft-gold',
                                            )}
                                        >
                                            {isDone && '✓'}
                                        </span>
                                        {challenge}
                                    </button>
                                );
                            })}
                        </div>
                        <div className="rounded-2xl bg-white/10 p-5">
                            <h3 className="mb-2 text-lg font-bold">Ranking</h3>
                            <ol aria-live="polite">
                                {ranking.map(({ name, points }, index) => (
                                    <li
                                        key={name}
                                        className={cn(
                                            'flex justify-between rounded-lg px-3.5 py-2.5 text-[15px] font-semibold',
                                            name === YOU && 'bg-soft-gold text-matte-black',
                                        )}
                                    >
                                        <span>
                                            {index + 1}º {name}
                                        </span>
                                        <span>{points} pontos</span>
                                    </li>
                                ))}
                            </ol>
                            <p className="mt-3 text-sm text-white/75">
                                Você define o prêmio, se quiser. Por exemplo: “O vencedor leva uma garrafa de
                                espumante!”
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
