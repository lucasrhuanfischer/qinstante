const SPOTS = [
    {
        title: 'Entrada e recepção',
        text: 'Um cartaz ou cavalete com o QR de pelo menos 15 cm. É o primeiro lugar que todo convidado vê.',
    },
    {
        title: 'Cada mesa',
        text: 'Uma plaquinha por mesa, junto ao número ou ao nome da mesa. Cerca de 5 cm de QR já funciona.',
    },
    { title: 'Bar', text: 'No balcão, na altura dos olhos. Quem espera a bebida tira e envia fotos.' },
    { title: 'Banheiros e lounge', text: 'Perto do espelho, o lugar preferido para selfies.' },
    {
        title: 'Telão (opcional)',
        text: 'Se quiser usar um telão, abra o modo apresentação no painel: as fotos aparecem ao vivo e o QR fica na tela para quem chegar depois.',
    },
];

const PINS = [
    { x: 160, y: 196 },
    { x: 112, y: 112 },
    { x: 262, y: 64 },
    { x: 278, y: 160 },
    { x: 160, y: 26 },
];

function Pin({ x, y, label }: { x: number; y: number; label: number }) {
    return (
        <g>
            <circle cx={x} cy={y} r="11" className="fill-soft-gold dark:fill-soft-gold-dark" />
            <text x={x} y={y + 4} textAnchor="middle" className="fill-matte-black text-[11px] font-bold">
                {label}
            </text>
        </g>
    );
}

export function VenueGuide() {
    return (
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
            <svg
                viewBox="0 0 320 220"
                role="img"
                aria-label="Planta de exemplo de um salão com os pontos onde colocar os QR codes"
                className="w-full max-w-sm shrink-0 rounded-xl bg-snow-white text-gray-400 dark:bg-matte-black dark:text-white/30 md:w-72"
            >
                <rect x="10" y="10" width="300" height="200" rx="12" fill="none" stroke="currentColor" />
                <rect x="110" y="16" width="100" height="18" rx="4" fill="currentColor" opacity="0.35" />
                <text x="160" y="50" textAnchor="middle" fill="currentColor" className="text-[10px]">
                    telão
                </text>
                {[70, 112, 154].map(x =>
                    [86, 138].map(y => (
                        <circle key={`${x}-${y}`} cx={x} cy={y} r="14" fill="currentColor" opacity="0.25" />
                    )),
                )}
                <rect x="236" y="40" width="54" height="16" rx="4" fill="currentColor" opacity="0.35" />
                <text x="263" y="88" textAnchor="middle" fill="currentColor" className="text-[10px]">
                    bar
                </text>
                <rect x="252" y="140" width="40" height="40" rx="4" fill="none" stroke="currentColor" />
                <rect x="130" y="204" width="60" height="6" fill="currentColor" />
                {PINS.map((pin, index) => (
                    <Pin key={index} x={pin.x} y={pin.y} label={index + 1} />
                ))}
            </svg>

            <ol className="flex flex-col gap-3">
                {SPOTS.map((spot, index) => (
                    <li key={spot.title} className="grid grid-cols-[28px_1fr] gap-3 text-sm">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-soft-gold text-xs font-bold text-matte-black dark:bg-soft-gold-dark">
                            {index + 1}
                        </span>
                        <span className="text-gray-600 dark:text-white/60">
                            <b className="block text-base text-matte-black dark:text-snow-white">
                                {spot.title}
                            </b>
                            {spot.text}
                        </span>
                    </li>
                ))}
            </ol>
        </div>
    );
}
