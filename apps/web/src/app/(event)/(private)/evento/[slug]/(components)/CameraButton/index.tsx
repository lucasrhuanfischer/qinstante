'use client';

import React, { useRef, useCallback } from 'react';
import { cn } from '@/shared/utils/helpers/cn';
import { useMemoryStore } from '@/shared/store/useMemory';

interface CameraButtonProps {
    onImageCapture?: (file: File) => void;
    disabled?: boolean;
    className?: string;
    children: React.ReactNode;
}

export function CameraButton({ onImageCapture, disabled = false, className, children }: CameraButtonProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { setImage, compressImage, validateImage, setError } = useMemoryStore(state => ({
        setImage: state.setImage,
        compressImage: state.compressImage,
        validateImage: state.validateImage,
        setError: state.setError,
    }));

    // Capturar pelo getUserMedia tirava o quadro no instante em que a câmera ligava, sem visor e antes do ajuste
    // de exposição, e a foto saía preta. O input com capture abre a câmera nativa no celular e o seletor no computador.
    const handleCapture = useCallback(() => {
        if (disabled || !fileInputRef.current) return;

        fileInputRef.current.value = '';
        fileInputRef.current.click();
    }, [disabled]);

    const handleFileSelect = useCallback(
        async (event: React.ChangeEvent<HTMLInputElement>) => {
            const rawFile = event.target.files?.[0];
            if (rawFile) {
                // No mobile (câmera), o browser pode devolver a mesma referência da última foto.
                // Sempre criar um novo File quebra essa referência e garante que cada captura é única.
                const file = new File([rawFile], `photo_${Date.now()}.jpg`, {
                    type: rawFile.type || 'image/jpeg',
                    lastModified: Date.now(),
                });

                if (!validateImage(file)) {
                    setError('Formato de imagem inválido ou arquivo muito grande');
                    return;
                }

                // Comprimir imagem se for maior que 1MB
                if (file.size > 1024 * 1024) {
                    try {
                        const compressedFile = await compressImage(file);
                        setImage(compressedFile);
                        onImageCapture?.(compressedFile);
                    } catch (error) {
                        console.error('Erro ao comprimir imagem:', error);
                        setImage(file);
                        onImageCapture?.(file);
                    }
                } else {
                    setImage(file);
                    onImageCapture?.(file);
                }
            }

            // Limpa o input para permitir selecionar/tirar outra foto
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        },
        [setImage, compressImage, validateImage, setError, onImageCapture],
    );

    return (
        <>
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                className="hidden"
                disabled={disabled}
            />

            <button
                type="button"
                onClick={handleCapture}
                disabled={disabled}
                className={cn(
                    'touch-manipulation transition active:scale-95 disabled:pointer-events-none disabled:opacity-40',
                    className,
                )}
            >
                {children}
            </button>
        </>
    );
}
