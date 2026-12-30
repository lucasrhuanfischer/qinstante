'use client';

import { useState } from 'react';
import { RadioChips } from '@/shared/components/form/radioChips';
import { EVENT_TYPE_OPTIONS } from '@/shared/consts/eventType';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { EventTypeEnum } from '@/shared/types/dtos';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { CreateEventLink } from './CreateEventLink';
import { Scene, SceneName } from './Scene';

interface EventTypeExample {
    source: SiteInteractionSourceEnum;
    title: string;
    text: string;
    eventName: string;
    scenes: [SceneName, SceneName, SceneName];
    challenges: string[];
}

const EXAMPLES: Record<EventTypeEnum, EventTypeExample> = {
    [EventTypeEnum.WEDDING]: {
        source: SiteInteractionSourceEnum.WEDDING,
        title: 'A rede social do seu casamento',
        text: 'O brinde na mesa dos primos, a pista lotada e a avó dançando.',
        eventName: 'Ana & João',
        scenes: ['couple', 'toast', 'selfie'],
        challenges: [
            'Tire uma foto brindando com os noivos',
            'Tire uma foto dançando na pista',
            'Tire uma foto com alguém que você não conhece',
        ],
    },
    [EventTypeEnum.BIRTHDAY]: {
        source: SiteInteractionSourceEnum.BIRTHDAY,
        title: 'A rede social do seu aniversário',
        text: 'A careta na hora de soprar as velas e a conversa que foi até de manhã.',
        eventName: 'Bia faz 30',
        scenes: ['party', 'candles', 'selfie'],
        challenges: [
            'Tire uma foto na hora do parabéns',
            'Tire uma selfie com quem está fazendo aniversário',
            'Recrie uma foto antiga com um amigo',
        ],
    },
    [EventTypeEnum.FIFTEENTH_BIRTHDAY]: {
        source: SiteInteractionSourceEnum.FIFTEENTH_BIRTHDAY,
        title: 'A rede social dos seus 15 anos',
        text: 'A turma da escola na pista e as selfies que só os amigos tiram.',
        eventName: '15 anos da Lara',
        scenes: ['debutante', 'dance-floor', 'selfie'],
        challenges: [
            'Tire uma foto com a debutante',
            'Tire uma foto dançando no meio da pista',
            'Tire uma selfie com toda a sua mesa',
        ],
    },
    [EventTypeEnum.CORPORATE]: {
        source: SiteInteractionSourceEnum.CORPORATE,
        title: 'A rede social do evento da sua empresa',
        text: 'As conversas do café, os times misturados e os bastidores.',
        eventName: 'Convenção anual',
        scenes: ['stage', 'team', 'coffee'],
        challenges: [
            'Tire uma foto da abertura do evento',
            'Tire uma foto com alguém de outra área',
            'Tire uma selfie com o seu time',
        ],
    },
    [EventTypeEnum.OTHER]: {
        source: SiteInteractionSourceEnum.OTHER,
        title: 'A rede social do seu evento',
        text: 'Formatura, chá de bebê, bodas ou confraternização: você escreve os desafios e o prêmio.',
        eventName: 'Festa da Marina',
        scenes: ['party', 'toast', 'selfie'],
        challenges: [
            'Tire uma foto brindando',
            'Tire uma foto dançando',
            'Tire uma foto com alguém que você não conhece',
        ],
    },
};

export function EventTypesSection() {
    const { track } = useTrackInteraction();
    const [type, setType] = useState(EventTypeEnum.WEDDING);
    const example = EXAMPLES[type];
    const [cover, ...photos] = example.scenes;

    const handleSelect = (selected: EventTypeEnum) => {
        track(SiteInteractionTypeEnum.EVENT_TYPE_SELECT, EXAMPLES[selected].source);
        setType(selected);
    };

    return (
        <section id="tipos" className="scroll-mt-16 px-4 pb-14 pt-4 sm:px-6 md:pb-24">
            <div className="mx-auto max-w-6xl">
                <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                    Funciona em qualquer comemoração
                </h2>
                <p className="mb-6 mt-4 text-[17px] text-gray-600 dark:text-white/70">
                    Escolha o seu tipo de evento e veja como ele fica.
                </p>
                <RadioChips
                    name="tipo-de-evento"
                    label="Tipo de evento"
                    hideLabel
                    options={EVENT_TYPE_OPTIONS}
                    value={type}
                    onChange={handleSelect}
                />

                <div className="mt-7 grid items-center gap-7 lg:grid-cols-[7fr_5fr] lg:gap-14">
                    <div className="grid aspect-[16/10] grid-cols-[2fr_1fr] grid-rows-2 gap-2.5">
                        <div className="relative row-span-2 overflow-hidden rounded-2xl">
                            <Scene name={cover} className="absolute inset-0" />
                            <p className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-5 pb-4 pt-12 text-xl font-bold text-white">
                                {example.eventName}
                            </p>
                        </div>
                        {photos.map(scene => (
                            <div key={scene} className="relative overflow-hidden rounded-2xl">
                                <Scene name={scene} className="absolute inset-0" />
                            </div>
                        ))}
                    </div>
                    <div>
                        <div aria-live="polite">
                            <h3 className="font-playfair text-[28px] font-bold leading-tight">
                                {example.title}
                            </h3>
                            <p className="mt-2.5 text-gray-600 dark:text-white/70">{example.text}</p>
                            <p className="mt-5 text-sm font-bold">Desafios que já vêm prontos</p>
                            <ul className="mt-1">
                                {example.challenges.map(challenge => (
                                    <li
                                        key={challenge}
                                        className="flex items-center gap-3 border-t border-soft-gold/30 py-3 font-medium first:border-t-0"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="size-4.5 shrink-0 rounded-full border-2 border-soft-gold"
                                        />
                                        {challenge}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <CreateEventLink
                            source={SiteInteractionSourceEnum.EVENT_TYPES}
                            eventType={type}
                            className="mt-5 max-sm:w-full"
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
