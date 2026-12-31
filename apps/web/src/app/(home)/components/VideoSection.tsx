'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const VIDEO_URL = 'https://www.instagram.com/p/DPykL4Yjb13/';

const InstagramEmbed = dynamic(() => import('react-social-media-embed').then(module => module.InstagramEmbed), {
    ssr: false,
});

export function VideoSection() {
    const frameRef = useRef<HTMLDivElement>(null);
    const [shouldLoad, setShouldLoad] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setShouldLoad(true);
                observer.disconnect();
            },
            { rootMargin: '800px 0px' },
        );
        if (frameRef.current) observer.observe(frameRef.current);

        return () => observer.disconnect();
    }, []);

    return (
        <section id="video" className="scroll-mt-16 px-4 py-14 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-9 lg:grid-cols-[minmax(0,1fr)_428px] lg:gap-20">
                <div>
                    <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                        Veja rodando em um casamento de verdade
                    </h2>
                    <p className="mt-4 max-w-xl text-[17px] text-gray-600 dark:text-white/70">
                        O vídeo mostra o Qinstante funcionando durante a festa, do jeito que os convidados usam.
                    </p>
                    <a
                        href={VIDEO_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex min-h-11 items-center font-semibold underline decoration-soft-gold decoration-2 underline-offset-4"
                    >
                        Abrir no Instagram
                    </a>
                </div>
                <div ref={frameRef} className="mx-auto min-h-[600px] w-full max-w-[428px]">
                    {shouldLoad && <InstagramEmbed url={VIDEO_URL} className="w-full" />}
                </div>
            </div>
        </section>
    );
}
