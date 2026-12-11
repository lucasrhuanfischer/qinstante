'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import useEvent from '@/shared/context/EventContext';
import { useMemoryStore } from '@/shared/store/useMemory';
import { CameraButton } from '../CameraButton';
import { GalleryButton } from '../GalleryButton';
import { GuestUpload } from '../GuestUpload';
import { CameraIcon, GridIcon, HomeIcon, UploadIcon } from '../GuestIcons';

const sideItemClassName =
    'flex h-full w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium text-snow-white/90 touch-manipulation';

export function GuestDock() {
    const { event } = useEvent();
    const pathname = usePathname();
    const { image, isUploading } = useMemoryStore(state => ({
        image: state.image,
        isUploading: state.isUploading,
    }));

    const basePath = `/evento/${event?.slug}`;
    const isGallery = pathname.endsWith('/fotos');
    const isDisabled = isUploading || !!image;

    return (
        <>
            <nav
                aria-label="Ações do evento"
                className="fixed inset-x-3 z-50 mx-auto flex h-[72px] max-w-md items-center justify-between rounded-[22px] bg-matte-black px-2.5 shadow-[0_10px_30px_rgba(28,27,25,0.25)] dark:bg-matte-black-contrast dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                style={{ bottom: 'calc(14px + env(safe-area-inset-bottom))' }}
            >
                {isGallery ? (
                    <Link href={basePath} className={sideItemClassName}>
                        <HomeIcon className="size-[22px]" />
                        <span>Início</span>
                    </Link>
                ) : (
                    <Link href={`${basePath}/fotos`} className={sideItemClassName}>
                        <GridIcon className="size-[22px]" />
                        <span>Ver fotos</span>
                    </Link>
                )}

                <CameraButton
                    disabled={isDisabled}
                    className="mx-1.5 flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-soft-gold text-[15px] font-bold text-matte-black"
                >
                    <CameraIcon className="size-[22px] [stroke-width:2]" />
                    Tirar foto
                </CameraButton>

                <GalleryButton disabled={isDisabled} className={sideItemClassName}>
                    <UploadIcon className="size-[22px]" />
                    <span>Da galeria</span>
                </GalleryButton>
            </nav>

            <GuestUpload />
        </>
    );
}
