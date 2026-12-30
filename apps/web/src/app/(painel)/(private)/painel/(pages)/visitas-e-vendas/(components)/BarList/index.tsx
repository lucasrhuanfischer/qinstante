export interface BarListItem {
    label: string;
    value: number;
    detail?: string;
}

interface BarListProps {
    title: string;
    description?: string;
    items: BarListItem[];
}

export function BarList({ title, description, items }: BarListProps) {
    const max = Math.max(...items.map(({ value }) => value), 1);

    return (
        <section className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-matte-black sm:p-6">
            <div>
                <h2 className="text-lg font-semibold text-matte-black dark:text-snow-white">{title}</h2>
                {description && <p className="mt-1 text-sm text-gray-600 dark:text-white/60">{description}</p>}
            </div>
            <ul className="flex flex-col gap-4">
                {items.map(({ label, value, detail }) => (
                    <li key={label} className="flex flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="text-gray-700 dark:text-white/80">{label}</span>
                            <span className="shrink-0 text-right">
                                <span className="text-base font-semibold tabular-nums text-matte-black dark:text-snow-white">
                                    {value.toLocaleString('pt-BR')}
                                </span>
                                {detail && (
                                    <span className="ml-2 text-gray-600 dark:text-white/60">{detail}</span>
                                )}
                            </span>
                        </div>
                        <div aria-hidden className="h-2 rounded-r bg-gray-100 dark:bg-white/10">
                            <div
                                className="h-full rounded-r bg-soft-gold"
                                style={{ width: `${(value / max) * 100}%` }}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
