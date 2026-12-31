import { useState } from 'react';

const ITEMS = [
    'Escaneie o QR com o seu celular antes de imprimir',
    'Imprima em papel fosco: o brilho atrapalha a câmera',
    'Passe o link para o cerimonialista e para o DJ avisarem os convidados',
    'Se for usar telão, deixe o modo apresentação aberto no computador',
];

export function DayChecklist() {
    const [checked, setChecked] = useState<boolean[]>(() => ITEMS.map(() => false));

    return (
        <ul className="flex flex-col gap-2">
            {ITEMS.map((item, index) => (
                <li key={item}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm text-gray-700 hover:bg-snow-white dark:text-white/70 dark:hover:bg-matte-black">
                        <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 shrink-0 accent-soft-gold"
                            checked={checked[index]}
                            onChange={e =>
                                setChecked(current =>
                                    current.map((value, i) => (i === index ? e.target.checked : value)),
                                )
                            }
                        />
                        <span className={checked[index] ? 'line-through opacity-60' : undefined}>{item}</span>
                    </label>
                </li>
            ))}
        </ul>
    );
}
