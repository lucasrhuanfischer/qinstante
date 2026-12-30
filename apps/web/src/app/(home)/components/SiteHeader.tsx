'use client';

import Link from 'next/link';
import ThemeToggleButton from '@/shared/components/ui/themeToggleButton';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { useAuth } from '@/shared/store/useAuth';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { CreateEventLink } from './CreateEventLink';
import { HEADER_LINKS } from './homeSections';
import { SectionLink } from './SectionLink';

const linkStyles =
    'inline-flex min-h-11 items-center font-semibold hover:text-soft-gold-dark dark:hover:text-soft-gold';

export function SiteHeader() {
    const isAuthenticated = useAuth(state => state.isAuthenticated);
    const { track } = useTrackInteraction();

    return (
        <header className="sticky top-0 z-50 border-b border-soft-gold/30 bg-white px-4 dark:bg-matte-black sm:px-6">
            <div className="mx-auto flex h-17 max-w-6xl items-center gap-4 text-[15px] lg:gap-6">
                <SectionLink
                    to="inicio"
                    aria-label="Qinstante, ir para o início"
                    className="font-nanum-brush text-4xl"
                >
                    Qinstante
                </SectionLink>
                <nav aria-label="Seções" className="ml-auto hidden gap-6 lg:flex">
                    {HEADER_LINKS.map(({ id, label }) => (
                        <SectionLink key={id} to={id} className={linkStyles}>
                            {label}
                        </SectionLink>
                    ))}
                </nav>
                <div className="ml-auto flex items-center gap-2 sm:gap-4 lg:ml-0">
                    <ThemeToggleButton type="icon" />
                    {isAuthenticated ? (
                        <Link href="/painel" className={linkStyles}>
                            Painel
                        </Link>
                    ) : (
                        <Link
                            href="/entrar"
                            className={linkStyles}
                            onClick={() =>
                                track(SiteInteractionTypeEnum.SIGN_IN_CLICK, SiteInteractionSourceEnum.HEADER)
                            }
                        >
                            Entrar
                        </Link>
                    )}
                    <CreateEventLink
                        source={SiteInteractionSourceEnum.HEADER}
                        className="hidden min-h-11 px-4 sm:inline-flex"
                    />
                </div>
            </div>
        </header>
    );
}
