import { UploadFile } from 'antd';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
    CalendarIcon,
    CameraIcon,
    GridIcon,
    UploadIcon,
} from '@/app/(event)/(private)/evento/[slug]/(components)/GuestIcons';

interface GuestPreviewProps {
    name?: string;
    image?: UploadFile[];
    date?: string | Date;
    description?: string;
    challengesEnabled?: boolean;
    hasPrize?: boolean;
}

function useObjectUrl(file?: Blob) {
    const [url, setUrl] = useState<string>();

    useEffect(() => {
        if (!file) {
            setUrl(undefined);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    return url;
}

function formatEventDate(value?: string | Date) {
    if (!value) return '';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const label = date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

    return label.charAt(0).toUpperCase() + label.slice(1);
}

export function GuestPreview({
    name,
    image,
    date,
    description,
    challengesEnabled,
    hasPrize,
}: GuestPreviewProps) {
    const coverUrl = useObjectUrl(image?.[0]?.originFileObj);
    const dateLabel = formatEventDate(date);
    const welcomeMessage = description?.trim();

    return (
        <figure className="mx-auto w-full max-w-[260px]" aria-label="Prévia da tela do convidado no celular">
            <div className="relative aspect-[9/19] overflow-hidden rounded-[2.5rem] border-[8px] border-matte-black bg-matte-black shadow-xl dark:border-gray-700 dark:bg-gray-700 dark:shadow-black/60 dark:ring-1 dark:ring-white/10">
                <div className="absolute left-1/2 top-2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-matte-black dark:bg-black dark:ring-1 dark:ring-gray-700" />

                <div
                    aria-hidden="true"
                    className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-snow-white text-matte-black dark:bg-matte-black dark:text-snow-white"
                >
                    <div className="relative flex h-[60px] shrink-0 items-end justify-center border-b border-champagne bg-snow-white pb-1.5 dark:border-white/10 dark:bg-matte-black">
                        <span className="font-nanum-brush text-lg leading-none">Qinstante</span>
                        <span className="absolute bottom-1.5 right-2.5 size-5 rounded-full border border-champagne dark:border-white/20" />
                    </div>

                    <div className="flex flex-1 flex-col overflow-hidden">
                        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-gradient-to-br from-champagne to-champagne-dark">
                            {coverUrl && (
                                <Image src={coverUrl} alt="" fill unoptimized className="object-cover" />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-black/65" />
                            <div className="absolute inset-x-3 bottom-2.5 text-white">
                                <p className="line-clamp-2 break-words text-base font-bold leading-tight tracking-tight">
                                    {name || 'Nome do evento'}
                                </p>
                                {dateLabel && (
                                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[9px] font-medium backdrop-blur-md">
                                        <CalendarIcon className="size-2.5" />
                                        {dateLabel}
                                    </span>
                                )}
                            </div>
                        </div>

                        {welcomeMessage && (
                            <p className="line-clamp-3 whitespace-pre-line break-words px-3 pt-2.5 text-[10px] leading-snug text-gray-500 dark:text-gray-400">
                                {welcomeMessage}
                            </p>
                        )}

                        {challengesEnabled && (
                            <div className="px-3 pt-2.5">
                                <div className="flex items-center gap-2 rounded-[10px] bg-matte-black p-2.5 text-snow-white dark:bg-matte-black-contrast">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[11px] font-bold leading-tight">
                                            {hasPrize ? 'Desafios valendo prêmio' : 'Desafios da festa'}
                                        </p>
                                        <p className="mt-0.5 text-[9px] leading-tight text-snow-white/70">
                                            Cumpra desafios e suba no ranking da festa
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-md bg-soft-gold px-2 py-1.5 text-[10px] font-bold text-matte-black">
                                        Participar
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="absolute inset-x-2 bottom-3 flex h-12 items-center justify-between rounded-2xl bg-matte-black px-1.5 shadow-[0_8px_20px_rgba(28,27,25,0.25)] dark:bg-matte-black-contrast dark:shadow-[0_8px_20px_rgba(0,0,0,0.5)]">
                        <span className="flex w-12 shrink-0 flex-col items-center gap-0.5 text-[8px] font-medium text-snow-white/90">
                            <GridIcon className="size-3.5" />
                            Ver fotos
                        </span>
                        <span className="mx-1 flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-soft-gold text-[11px] font-bold text-matte-black">
                            <CameraIcon className="size-3.5 [stroke-width:2]" />
                            Tirar foto
                        </span>
                        <span className="flex w-12 shrink-0 flex-col items-center gap-0.5 text-[8px] font-medium text-snow-white/90">
                            <UploadIcon className="size-3.5" />
                            Da galeria
                        </span>
                    </div>
                </div>
            </div>
            <figcaption className="mt-3 text-center text-xs text-gray-500 dark:text-white/50">
                Assim o convidado vê o evento ao escanear o QR code
            </figcaption>
        </figure>
    );
}
