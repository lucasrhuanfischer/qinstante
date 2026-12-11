'use client';

import { useMemoryCrud } from '@/shared/hooks/useMemoryCrud';
import { MemoryDTO } from '@/shared/types/dtos';
import { cn, formatDate } from '@/shared/utils';
import { DownloadOutlined } from '@ant-design/icons';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Button } from '../../ui';

interface PolaroidProps {
    memory: Partial<MemoryDTO>;
    priority?: boolean;
    showDownloadButton?: boolean;
    fitImage?: boolean;
    maxImageHeight?: string;
}

const MIN_FIT_RATIO = 9 / 16;
const MAX_FIT_RATIO = 16 / 9;
const DEFAULT_FIT_RATIO = 3 / 4;

/**
 * @TODO: change this priority to true in the future, after the blur image is implemented
 */
export function Polaroid({
    memory,
    priority = false,
    showDownloadButton = false,
    fitImage = false,
    maxImageHeight = '42svh',
}: PolaroidProps) {
    const [isRevealed, setIsRevealed] = useState(false);
    const [isImageLoading, setIsImageLoading] = useState(true);
    const [hasImageError, setHasImageError] = useState(false);
    const [imageRatio, setImageRatio] = useState(DEFAULT_FIT_RATIO);

    const { downloadMemoryMutation } = useMemoryCrud();

    useEffect(() => {
        const timer = setTimeout(() => setIsRevealed(true), 300);

        return () => clearTimeout(timer);
    }, [memory]);

    return (
        <div className="relative">
            <div
                className={cn(
                    'relative max-w-[calc(100vw-2rem)] bg-white shadow-2xl transform rotate-2 hover:rotate-0 transition-all duration-1500 ease-out animate-float',
                    fitImage ? 'p-3 pb-3' : 'w-[23rem] p-4 pb-8',
                )}
                style={
                    fitImage
                        ? {
                              width: `min(23rem, calc(100vw - 2rem), calc(${maxImageHeight} * ${imageRatio} + 2.25rem))`,
                          }
                        : undefined
                }
            >
                <div className={cn('relative bg-gray-100 shadow-inner', fitImage ? 'p-1.5' : 'p-2')}>
                    <div
                        className={cn(
                            'relative w-full overflow-hidden bg-matte-black',
                            !fitImage && 'aspect-[10/11]',
                        )}
                        style={fitImage ? { aspectRatio: imageRatio } : undefined}
                    >
                        {/* Polaroid reveal effect (black layer) */}
                        <div
                            className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                                isRevealed ? 'opacity-0' : 'opacity-100'
                            }`}
                        >
                            <div className="w-full h-full bg-matte-black" />
                        </div>

                        {/* Image container */}
                        <div
                            className={`absolute inset-0 transition-opacity duration-1500 ease-out ${
                                isRevealed ? 'opacity-100' : 'opacity-0'
                            }`}
                        >
                            {memory.file?.url ? (
                                <div className="relative w-full h-full bg-white flex items-center justify-center">
                                    {/* Loading skeleton */}
                                    {isImageLoading && !hasImageError && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="w-full h-full bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200">
                                                <div
                                                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"
                                                    style={{ backgroundSize: '200% 100%' }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Error state */}
                                    {hasImageError && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                                            <svg
                                                className="w-16 h-16 mb-2 opacity-50"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                />
                                            </svg>
                                            <span className="text-sm">Erro ao carregar imagem</span>
                                        </div>
                                    )}

                                    {!hasImageError && (
                                        <Image
                                            src={memory.file.url}
                                            alt={memory.description || 'Memória especial'}
                                            fill
                                            className={cn(
                                                'transition-opacity duration-500',
                                                fitImage ? 'object-contain' : 'object-cover',
                                                isImageLoading ? 'opacity-0' : 'opacity-100',
                                            )}
                                            priority={priority}
                                            loading={priority ? 'eager' : 'lazy'}
                                            quality={100}
                                            onLoad={event => {
                                                const { naturalWidth, naturalHeight } = event.currentTarget;

                                                if (fitImage && naturalWidth && naturalHeight) {
                                                    const ratio = naturalWidth / naturalHeight;
                                                    setImageRatio(
                                                        Math.min(MAX_FIT_RATIO, Math.max(MIN_FIT_RATIO, ratio)),
                                                    );
                                                }

                                                setIsImageLoading(false);
                                            }}
                                            onError={() => {
                                                setIsImageLoading(false);
                                                setHasImageError(true);
                                            }}
                                            sizes="(max-width: 768px) 90vw, 352px"
                                        />
                                    )}
                                </div>
                            ) : (
                                <div className="relative w-full h-full bg-white flex items-center justify-center text-gray-400">
                                    <div className="text-center">
                                        <svg
                                            className="w-16 h-16 mx-auto mb-2 opacity-50"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                        <span className="text-sm">Sem imagem</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className={cn('px-2 w-full', fitImage ? 'mt-2' : 'mt-4')}>
                    <div className={cn('text-center', !fitImage && 'mb-2')}>
                        <p className="text-sm text-gray-600 font-mono">
                            {formatDate(memory.createdAt || new Date())}
                        </p>
                    </div>

                    {memory?.description && (
                        <div className="text-center mb-2">
                            <p className="text-sm text-gray-800 leading-relaxed break-words">
                                {memory.description}
                            </p>
                        </div>
                    )}

                    {memory?.message && (
                        <div className="text-center">
                            <p className="text-sm text-gray-600 italic break-words">
                                &quot;{memory.message}&quot;
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {showDownloadButton && memory.file?.url && !hasImageError && (
                <div className="mt-4 flex justify-center">
                    <Button
                        icon={<DownloadOutlined />}
                        loading={downloadMemoryMutation.isPending}
                        onClick={() => memory.id && downloadMemoryMutation.mutate({ memoryIds: [memory.id] })}
                        disabled={!memory.id}
                        className="w-3/5"
                    >
                        Baixar
                    </Button>
                </div>
            )}

            {/* decorative elements */}
            <div className="absolute -top-4 -left-4 w-8 h-8 bg-yellow-200 rounded-full opacity-60 animate-float-delayed" />
            <div className="absolute -bottom-4 -right-4 w-6 h-6 bg-pink-200 rounded-full opacity-60 animate-float-delayed-2" />
            <div className="absolute top-1/2 -left-6 w-4 h-4 bg-blue-200 rounded-full opacity-40 animate-float-delayed-3" />
        </div>
    );
}
