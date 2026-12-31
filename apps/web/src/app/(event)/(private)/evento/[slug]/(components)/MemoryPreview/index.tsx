'use client';

import React, { useCallback } from 'react';
import { useMemoryStore } from '@/shared/store/useMemory';
import useMemory from '@/shared/store/useMemory';
import { TextArea } from '@/shared/components/form';
import { PRIVACY_PATH, TERMS_PATH } from '@/shared/consts/legal';
import { Polaroid } from '@/shared/components/common/Pollaroid';
import { CloseIcon, TrophyIcon } from '../GuestIcons';

// Altura da tela menos cabeçalho, rodapé, campo de mensagem e cartão do desafio, para que tudo caiba sem rolar.
const PHOTO_MAX_HEIGHT = 'max(10rem, calc(100svh - 22.5rem - env(safe-area-inset-bottom)))';
const PHOTO_MAX_HEIGHT_WITH_CHALLENGE = 'max(9rem, calc(100svh - 27.5rem - env(safe-area-inset-bottom)))';

interface MemoryPreviewProps {
    isLoading?: boolean;
    onSubmit?: (data: { image: File; message: string }) => void;
    onCancel?: () => void;
}

export function MemoryPreview({ isLoading = false, onSubmit, onCancel }: MemoryPreviewProps) {
    const { image, imageUrl, message, showPreview, cancelProcess, challenge } = useMemoryStore(state => ({
        image: state.image,
        challenge: state.challenge,
        imageUrl: state.imageUrl,
        message: state.message,
        showPreview: state.showPreview,
        cancelProcess: state.cancelProcess,
    }));

    const handleSubmit = useCallback(() => {
        if (image) {
            onSubmit?.({ image, message });
        }
    }, [image, message, onSubmit]);

    const handleCancel = useCallback(() => {
        onCancel?.();
        cancelProcess();
    }, [onCancel, cancelProcess]);

    const handleMessageChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        useMemory.setState({ message: e.target.value });
    }, []);

    if (!showPreview || !image || !imageUrl) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="memory-preview-title"
            className="fixed inset-0 z-[9999] flex flex-col bg-snow-white text-matte-black dark:bg-matte-black dark:text-snow-white"
        >
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-champagne px-2 dark:border-white/10">
                <span className="size-10" />
                <h2 id="memory-preview-title" className="text-[15px] font-bold">
                    {challenge ? 'Foto do desafio' : 'Nova foto'}
                </h2>
                <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isLoading}
                    aria-label="Fechar sem enviar"
                    className="grid size-10 place-items-center rounded-full text-gray-500 touch-manipulation disabled:opacity-40 dark:text-gray-400"
                >
                    <CloseIcon className="size-5" />
                </button>
            </header>

            <div className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
                <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 py-3">
                    <div className="flex justify-center py-1">
                        <Polaroid
                            fitImage
                            maxImageHeight={challenge ? PHOTO_MAX_HEIGHT_WITH_CHALLENGE : PHOTO_MAX_HEIGHT}
                            memory={{
                                description: '',
                                file: {
                                    id: 'temp-file',
                                    name: 'uploaded-image',
                                    path: '',
                                    size: 0,
                                    url: imageUrl,
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString(),
                                },
                            }}
                        />
                    </div>

                    {challenge && (
                        <div className="flex items-start gap-2.5 rounded-[14px] border border-champagne bg-white p-3 dark:border-white/10 dark:bg-matte-black-contrast">
                            <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-matte-black text-soft-gold dark:bg-soft-gold dark:text-matte-black">
                                <TrophyIcon className="size-4" />
                            </span>
                            <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug">
                                <span className="block text-[11px] font-bold uppercase tracking-[0.05em] text-soft-gold-dark dark:text-soft-gold">
                                    Desafio
                                </span>
                                {challenge.title}
                            </p>
                        </div>
                    )}

                    <TextArea
                        value={message}
                        onChange={handleMessageChange}
                        placeholder="Deixe uma mensagem (opcional)"
                        className="w-full resize-none rounded-[14px] px-3 py-2.5 text-base touch-manipulation"
                        rows={2}
                        maxLength={200}
                    />
                </div>
            </div>

            <div className="shrink-0 border-t border-champagne bg-snow-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 dark:border-white/10 dark:bg-matte-black">
                <div className="mx-auto flex w-full max-w-md gap-2">
                    <button
                        type="button"
                        onClick={handleCancel}
                        disabled={isLoading}
                        className="h-12 shrink-0 rounded-2xl border border-champagne-dark px-4 text-sm font-semibold text-gray-600 touch-manipulation disabled:opacity-40 dark:border-white/20 dark:text-gray-300"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl bg-soft-gold px-3 text-[15px] font-bold text-matte-black touch-manipulation transition active:scale-[0.98] disabled:opacity-60"
                    >
                        {isLoading && (
                            <span
                                aria-hidden="true"
                                className="size-4 animate-spin rounded-full border-2 border-matte-black/30 border-t-matte-black"
                            />
                        )}
                        <span className="truncate">
                            {isLoading ? 'Enviando…' : challenge ? 'Enviar e cumprir desafio' : 'Enviar foto'}
                        </span>
                    </button>
                </div>
                <p className="mx-auto mt-2 max-w-md text-center text-xs text-gray-600 dark:text-white/60">
                    Ao enviar, você aceita os{' '}
                    <a href={TERMS_PATH} target="_blank" className="underline">
                        Termos
                    </a>{' '}
                    e a{' '}
                    <a href={PRIVACY_PATH} target="_blank" className="underline">
                        Política de privacidade
                    </a>
                    .
                </p>
            </div>
        </div>
    );
}
