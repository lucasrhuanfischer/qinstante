'use client';

import { useEffect, useMemo, useState } from 'react';
import { Image as AntdImage, Upload, UploadFile } from 'antd';
import { DeleteOutlined, EyeOutlined, PictureOutlined, SwapOutlined } from '@ant-design/icons';
import { Controller, useFormContext } from 'react-hook-form';
import { cn } from '@/shared/utils/helpers/cn';

interface EventCoverFieldProps {
    name?: string;
}

function useCoverUrl(file?: UploadFile) {
    const localFile = file?.originFileObj;
    const objectUrl = useMemo(() => (localFile ? URL.createObjectURL(localFile) : undefined), [localFile]);

    useEffect(() => {
        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [objectUrl]);

    return objectUrl ?? file?.url ?? file?.thumbUrl;
}

const actionClassName =
    'inline-flex h-9 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-black/75 touch-manipulation';

function CoverPreview({
    file,
    onChange,
    hasError,
}: {
    file?: UploadFile;
    onChange: (files: UploadFile[]) => void;
    hasError: boolean;
}) {
    const [previewOpen, setPreviewOpen] = useState(false);
    const url = useCoverUrl(file);

    const picker = (children: React.ReactNode, className?: string) => (
        <Upload
            accept="image/*"
            showUploadList={false}
            maxCount={1}
            beforeUpload={() => false}
            onChange={({ fileList }) => onChange(fileList.slice(-1))}
            className={className}
        >
            {children}
        </Upload>
    );

    if (!url) {
        return picker(
            <div
                role="button"
                tabIndex={0}
                className={cn(
                    'flex aspect-[16/9] max-h-72 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-champagne-dark bg-snow-white text-center transition hover:border-soft-gold dark:border-white/15 dark:bg-white/[0.03] dark:hover:border-soft-gold',
                    hasError && 'border-red-500 dark:border-red-500',
                )}
            >
                <PictureOutlined className="text-3xl text-soft-gold" />
                <span className="text-sm font-semibold text-matte-black dark:text-snow-white">
                    Adicionar foto de capa
                </span>
                <span className="px-6 text-xs text-gray-500 dark:text-white/50">
                    Ela aparece no topo da tela dos convidados. Prefira uma foto na horizontal.
                </span>
            </div>,
            'block w-full [&_.ant-upload]:block [&_.ant-upload]:w-full',
        );
    }

    return (
        <div className="relative overflow-hidden rounded-2xl bg-matte-black">
            {/* eslint-disable-next-line @next/next/no-img-element -- a prévia pode ser um blob: local, fora do otimizador */}
            <img
                src={url}
                alt="Foto de capa do evento"
                className="aspect-[16/9] max-h-72 w-full object-cover"
            />

            <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-end gap-2 bg-gradient-to-t from-black/60 to-transparent p-3 pt-10">
                <button type="button" className={actionClassName} onClick={() => setPreviewOpen(true)}>
                    <EyeOutlined /> Ver
                </button>
                {picker(
                    <button type="button" className={actionClassName}>
                        <SwapOutlined /> Trocar
                    </button>,
                )}
                <button type="button" className={actionClassName} onClick={() => onChange([])}>
                    <DeleteOutlined /> Remover
                </button>
            </div>

            <AntdImage
                src={url}
                alt="Foto de capa do evento"
                wrapperStyle={{ display: 'none' }}
                preview={{ visible: previewOpen, onVisibleChange: setPreviewOpen }}
            />
        </div>
    );
}

export function EventCoverField({ name = 'image' }: EventCoverFieldProps) {
    const { control } = useFormContext();

    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <div className="flex flex-col gap-1.5">
                    <CoverPreview
                        file={(field.value as UploadFile[] | undefined)?.[0]}
                        onChange={field.onChange}
                        hasError={!!fieldState.error}
                    />
                    {fieldState.error && (
                        <span className="text-xs text-red-600 dark:text-red-400">
                            {fieldState.error.message || 'Imagem inválida'}
                        </span>
                    )}
                </div>
            )}
        />
    );
}
