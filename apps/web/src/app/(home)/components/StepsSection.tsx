const STEPS = [
    {
        title: 'Crie o evento',
        text: 'Informe o tipo, o nome e a data. Os desafios já vêm prontos para a sua festa.',
    },
    { title: 'Espalhe o QR code', text: 'Baixe, imprima e coloque nas mesas, no bar e na entrada.' },
    {
        title: 'Acompanhe as fotos',
        text: 'Veja cada foto chegar na galeria. Se quiser, mostre tudo ao vivo em uma TV ou telão.',
    },
];

export function StepsSection() {
    return (
        <section id="como-funciona" className="scroll-mt-16 px-4 pb-14 pt-4 sm:px-6 md:pb-24">
            <div className="mx-auto max-w-6xl">
                <h2 className="font-playfair text-3xl font-bold leading-tight lg:text-[42px]">
                    Pronto em três passos
                </h2>
                <ol className="mt-8 grid gap-7 sm:grid-cols-3 lg:gap-11">
                    {STEPS.map(({ title, text }, index) => (
                        <li key={title} className="border-t-3 border-soft-gold pt-4">
                            <p
                                aria-hidden="true"
                                className="font-playfair text-[40px] font-bold leading-none text-soft-gold-dark dark:text-soft-gold"
                            >
                                {index + 1}
                            </p>
                            <h3 className="mt-2 text-lg font-bold">{title}</h3>
                            <p className="mt-1 text-gray-600 dark:text-white/70">{text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
