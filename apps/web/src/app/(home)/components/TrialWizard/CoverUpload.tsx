'use client';

import { useEffect, useRef, useState } from 'react';
import { CameraOutlined } from '@ant-design/icons';
import { cn } from '@/shared/utils';

interface CoverUploadProps {
    value?: File | null;
    onChange: (file: File | null) => void;
    className?: string;
}

/**
 * Upload opcional da foto de capa do evento. O preview é circular, simulando
 * exatamente como a imagem aparece na página do evento (frente `(event)`).
 */
export function CoverUpload({ value, onChange, className }: CoverUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!value) {
            setPreview(null);
            return;
        }
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.files?.[0] ?? null);
        e.target.value = ''; // permite re-selecionar o mesmo arquivo
    };

    return (
        <div className={cn('flex flex-col items-center gap-2', className)}>
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-label={preview ? 'Trocar foto de capa' : 'Adicionar foto de capa'}
                className="group relative w-28 h-28 rounded-full overflow-hidden border-4 border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 flex items-center justify-center transition-colors hover:border-soft-gold dark:hover:border-soft-gold-dark"
            >
                {preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={preview}
                        alt="Pré-visualização da foto de capa"
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <CameraOutlined className="text-2xl text-gray-400 dark:text-gray-500" />
                )}
                <span className="absolute inset-0 hidden items-center justify-center bg-black/40 text-xs font-medium text-white group-hover:flex">
                    {preview ? 'Trocar' : 'Adicionar'}
                </span>
            </button>

            <div className="flex flex-col items-center gap-0.5">
                <span className="text-xs text-gray-500 dark:text-gray-500">Foto de capa (opcional)</span>
                {value && (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="text-xs font-medium text-soft-gold dark:text-soft-gold-dark hover:opacity-80"
                    >
                        Remover
                    </button>
                )}
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                tabIndex={-1}
                aria-hidden
                onChange={handleSelect}
            />
        </div>
    );
}
