'use client';

import Image from 'next/image';
import coupleH from '@/assets/images/home/couple-h.png';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { secondaryCta } from './buttonStyles';
import { CreateEventLink } from './CreateEventLink';
import { SectionLink } from './SectionLink';

export function Hero() {
    const { track } = useTrackInteraction();

    return (
        <section
            id="inicio"
            className="relative isolate scroll-mt-20 overflow-hidden bg-white px-4 pt-9 dark:bg-matte-black sm:px-6 md:flex md:min-h-[min(680px,82vh)] md:items-center md:pb-36 md:pt-14"
        >
            <div className="absolute inset-x-0 bottom-0 -z-20 h-[380px] md:inset-y-0 md:left-auto md:h-full md:w-[72%]">
                <Image
                    src={coupleH}
                    alt="Casal de noivos celebrando o casamento com os convidados"
                    fill
                    priority
                    sizes="(min-width: 768px) 72vw, 100vw"
                    placeholder="blur"
                    className="object-cover object-[50%_20%]"
                />
            </div>
            <div className="absolute inset-x-0 bottom-0 -z-10 h-[381px] bg-linear-to-b from-white from-5% to-transparent to-35% dark:from-matte-black md:h-full md:bg-linear-to-r md:from-30% md:to-66%" />

            <div className="mx-auto w-full max-w-6xl pb-[340px] md:pb-0">
                <h1 className="max-w-[10.5em] font-playfair text-[40px] font-bold leading-[1.08] text-balance lg:text-[56px]">
                    A rede social do seu evento
                </h1>
                <p className="mt-4 text-lg leading-relaxed md:max-w-xs lg:max-w-lg">
                    Seus convidados postam, curtem e disputam o ranking em um espaço só de vocês. E, se vocês
                    quiserem, tudo aparece ao vivo no telão.
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row md:max-lg:max-w-72 md:max-lg:flex-col">
                    <CreateEventLink source={SiteInteractionSourceEnum.HERO} />
                    <SectionLink
                        to="demonstracao"
                        className={secondaryCta}
                        onNavigate={() =>
                            track(SiteInteractionTypeEnum.HOW_IT_WORKS_CLICK, SiteInteractionSourceEnum.HERO)
                        }
                    >
                        Ver como funciona
                    </SectionLink>
                </div>
                <p className="mt-4 text-sm md:max-w-xs lg:max-w-md">
                    Os convidados enviam fotos sem baixar app nem criar conta.
                </p>
            </div>
        </section>
    );
}
