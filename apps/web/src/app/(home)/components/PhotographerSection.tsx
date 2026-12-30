import { cn } from '@/shared/utils/helpers/cn';
import { Scene, SceneName } from './Scene';

const PHOTOS: { scene: SceneName; caption: string; className: string }[] = [
    { scene: 'couple', caption: 'Foto oficial', className: 'left-0 top-[3%] w-[58%] -rotate-3' },
    { scene: 'selfie', caption: 'Mesa 7', className: 'right-0 top-0 w-[36%] rotate-5' },
    { scene: 'dance-floor', caption: '2h da manhã', className: 'right-[2%] top-[45%] w-[42%] -rotate-4' },
    { scene: 'toast', caption: 'Viva os noivos!', className: 'bottom-0 left-[13%] w-[36%] rotate-4' },
];

export function PhotographerSection() {
    return (
        <section
            id="fotografo"
            className="scroll-mt-16 bg-champagne/45 px-4 py-14 dark:bg-soft-gold-dark/15 sm:px-6 md:py-24"
        >
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-18">
                <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[560px]">
                    {PHOTOS.map(({ scene, caption, className }) => (
                        <figure
                            key={scene}
                            className={cn(
                                'absolute bg-white p-[2.2%] pb-0 text-center text-[13px] font-medium text-matte-black shadow-xl',
                                className,
                            )}
                        >
                            <Scene name={scene} className="aspect-square" />
                            <figcaption className="pb-2.5 pt-2 leading-tight">{caption}</figcaption>
                        </figure>
                    ))}
                </div>
                <div>
                    <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                        O fotógrafo registra o protocolo. Seus convidados registram o resto.
                    </h2>
                    <div className="mt-6 flex flex-col gap-5">
                        <div>
                            <h3 className="text-lg font-bold">Com o fotógrafo</h3>
                            <p className="text-gray-700 dark:text-white/70">
                                A entrada, as alianças, os padrinhos e as fotos posadas com a família.
                            </p>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold">Com o Qinstante</h3>
                            <p className="text-gray-700 dark:text-white/70">
                                O brinde na mesa dos primos, a pista lotada e a avó dançando.
                            </p>
                        </div>
                    </div>
                    <p className="mt-6 text-[17px] text-gray-700 dark:text-white/70">
                        As fotos dos convidados ficam guardadas em um só álbum, sem você precisar pedir de um em
                        um no dia seguinte.
                    </p>
                </div>
            </div>
        </section>
    );
}
