import { CameraOutlined, PictureOutlined, TrophyOutlined, UploadOutlined } from '@ant-design/icons';
import { UploadFile } from 'antd';
import Image from 'next/image';
import { useEffect, useState } from 'react';

interface GuestPreviewProps {
    name?: string;
    image?: UploadFile[];
    challengesEnabled?: boolean;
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

export function GuestPreview({ name, image, challengesEnabled }: GuestPreviewProps) {
    const coverUrl = useObjectUrl(image?.[0]?.originFileObj);

    return (
        <figure className="mx-auto w-full max-w-[260px]" aria-label="Prévia da tela do convidado no celular">
            <div className="relative aspect-[9/19] overflow-hidden rounded-[2.5rem] border-[8px] border-matte-black bg-matte-black shadow-xl dark:border-gray-700 dark:bg-gray-700 dark:shadow-black/60 dark:ring-1 dark:ring-white/10">
                <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-matte-black dark:bg-black dark:ring-1 dark:ring-gray-700" />

                <div className="flex h-full flex-col overflow-hidden rounded-[2rem]">
                    <div className="flex items-center justify-between border-b border-gray-200 bg-snow-white px-3 pb-2 pt-8 dark:border-gray-700 dark:bg-matte-black">
                        <span className="font-nanum-brush text-lg font-bold text-matte-black dark:text-snow-white">
                            Qinstante
                        </span>
                        <span className="h-6 w-6 rounded-full border border-gray-200 dark:border-gray-600" />
                    </div>

                    <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-champagne px-4 dark:bg-champagne-dark">
                        {coverUrl && (
                            <div className="relative h-24 w-24 overflow-hidden rounded-full">
                                <Image
                                    src={coverUrl}
                                    alt="Foto de capa do evento"
                                    fill
                                    unoptimized
                                    className="object-cover"
                                />
                            </div>
                        )}
                        <p className="w-full break-words text-center text-base font-bold text-matte-black dark:text-snow-white">
                            {name || 'Nome do evento'}
                        </p>
                        <div className="mt-2 flex w-full flex-col gap-2">
                            <span className="flex items-center justify-center gap-2 rounded-lg bg-soft-gold py-3 text-xs font-bold text-snow-white dark:bg-soft-gold-dark">
                                <CameraOutlined /> Tirar uma foto
                            </span>
                            <span className="flex items-center justify-center gap-2 rounded-lg bg-soft-gold py-3 text-xs font-bold text-snow-white dark:bg-soft-gold-dark">
                                <UploadOutlined /> Carregar fotos
                            </span>
                        </div>
                        {challengesEnabled && (
                            <div className="flex w-full items-start gap-2 rounded-lg border border-soft-gold/40 bg-snow-white p-2 text-left dark:border-soft-gold-dark/50 dark:bg-matte-black">
                                <TrophyOutlined className="mt-0.5 text-xs text-soft-gold dark:text-soft-gold-dark" />
                                <p className="text-[11px] leading-snug text-matte-black dark:text-snow-white">
                                    <span className="font-bold">Desafio:</span> Tire uma foto comendo um
                                    brigadeiro
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-around border-t border-gray-200 bg-white pb-4 pt-2 text-base dark:border-gray-700 dark:bg-matte-black">
                        <PictureOutlined className="text-gray-600 dark:text-gray-400" />
                        <span className="rounded-lg bg-snow-white px-3 py-1 text-soft-gold dark:bg-soft-gold/[0.36] dark:text-soft-gold-dark">
                            <CameraOutlined />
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
