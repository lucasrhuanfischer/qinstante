import Image from 'next/image';
import mockupDesktop from '@/assets/images/home/mockup-desktop.png';
import mockupIos from '@/assets/images/home/mockup-ios.png';

const BENEFITS = [
    { title: 'Fotos com mensagem', text: 'Cada foto guarda a data e o recado de quem enviou.' },
    {
        title: 'Você no controle',
        text: 'Escreva seus desafios, defina o prêmio e oculte qualquer foto quando quiser.',
    },
    { title: 'Pronto para baixar', text: 'Encontre as mais curtidas no painel e baixe as que quiser guardar.' },
];

export function AlbumSection() {
    return (
        <section id="album" className="scroll-mt-16 px-4 py-14 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[7fr_5fr] lg:gap-18">
                <div className="relative pr-[9%]">
                    <Image
                        src={mockupDesktop}
                        alt="Álbum do evento aberto no computador"
                        sizes="(min-width: 1024px) 600px, 90vw"
                        className="w-full"
                    />
                    <Image
                        src={mockupIos}
                        alt="Álbum do evento aberto no celular"
                        sizes="(min-width: 1024px) 150px, 22vw"
                        className="absolute -bottom-[7%] right-0 w-[22%] drop-shadow-xl"
                    />
                </div>
                <div>
                    <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                        Depois da festa, um álbum com o olhar de todos
                    </h2>
                    <div className="mt-6 flex flex-col gap-5">
                        {BENEFITS.map(({ title, text }) => (
                            <div key={title}>
                                <h3 className="text-lg font-bold">{title}</h3>
                                <p className="mt-1 text-gray-600 dark:text-white/70">{text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
