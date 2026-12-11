'use client';

import React from 'react';
import Link from 'next/link';
import ThemeToggleButton from '@/shared/components/ui/themeToggleButton';
import useEvent, { EventProvider } from '@/shared/context/EventContext';
import { cn } from '@/shared/utils';
import { GuestDock } from './[slug]/(components)/GuestDock';

function Page({ children }: { children: React.ReactNode }) {
    const { isFinished } = useEvent();

    return (
        <div className="flex min-h-dvh flex-col bg-snow-white text-matte-black dark:bg-matte-black dark:text-snow-white">
            <header className="sticky top-0 z-40 h-12 border-b border-champagne bg-snow-white dark:border-white/10 dark:bg-matte-black">
                <div className="relative mx-auto flex h-full max-w-3xl items-center justify-center">
                    <Link
                        href="/"
                        className="font-nanum-brush text-2xl text-matte-black hover:text-matte-black dark:text-snow-white dark:hover:text-snow-white"
                    >
                        Qinstante
                    </Link>
                    <div className="absolute right-1 top-1/2 -translate-y-1/2">
                        <ThemeToggleButton type="icon" />
                    </div>
                </div>
            </header>

            <main
                className={cn(
                    'mx-auto flex w-full max-w-3xl flex-1 flex-col touch-manipulation',
                    isFinished ? 'pb-8' : 'pb-[calc(7rem+env(safe-area-inset-bottom))]',
                )}
            >
                {children}
            </main>

            {!isFinished && <GuestDock />}
        </div>
    );
}

export default function EventLayout({ children }: { children: React.ReactNode }) {
    return (
        <EventProvider>
            <Page>{children}</Page>
        </EventProvider>
    );
}
