import { useEffect, useMemo, useState } from 'react';
import { UploadFile } from 'antd';

interface GuestPreviewProps {
    name?: string;
    description?: string;
    image?: UploadFile[];
}

function initialsOf(name?: string) {
    const words = (name || '').split(/\s+|&/).filter(Boolean);
    return (
        words
            .slice(0, 2)
            .map(word => word[0]?.toUpperCase())
            .join('') || 'Q'
    );
}

export function GuestPreview({ name, description, image }: GuestPreviewProps) {
    const file = image?.[0]?.originFileObj;
    const [coverUrl, setCoverUrl] = useState<string>();

    useEffect(() => {
        if (!file) {
            setCoverUrl(undefined);
            return;
        }

        const url = URL.createObjectURL(file);
        setCoverUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    const initials = useMemo(() => initialsOf(name), [name]);

    return (
        <figure className="mx-auto w-full max-w-[280px]" aria-label="Prévia da tela do convidado">
            <div className="overflow-hidden rounded-[28px] border-[6px] border-matte-black bg-snow-white shadow-xl dark:border-matte-black-contrast dark:bg-matte-black">
                <div
                    className="flex h-36 items-center justify-center bg-gradient-to-br from-champagne to-soft-gold bg-cover bg-center text-3xl font-semibold text-matte-black/70"
                    style={coverUrl ? { backgroundImage: `url(${coverUrl})` } : undefined}
                >
                    {!coverUrl && initials}
                </div>
                <div className="flex flex-col items-center gap-2 px-4 py-5 text-center">
                    <p className="text-lg font-semibold text-matte-black dark:text-snow-white break-words w-full">
                        {name || 'Nome do evento'}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-white/60 break-words w-full">
                        {description || 'Compartilhe com a gente as fotos que você tirar hoje.'}
                    </p>
                    <span className="mt-2 w-full rounded-lg bg-soft-gold py-2 text-sm font-bold text-snow-white dark:bg-soft-gold-dark">
                        Enviar minhas fotos
                    </span>
                </div>
            </div>
            <figcaption className="mt-3 text-center text-xs text-gray-500 dark:text-white/50">
                O que o convidado vê ao escanear o QR code
            </figcaption>
        </figure>
    );
}
