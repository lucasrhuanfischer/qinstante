'use client';

import { MouseEvent, ReactNode } from 'react';
import { HomeSectionId } from './homeSections';

interface SectionLinkProps {
    to: HomeSectionId;
    children: ReactNode;
    className?: string;
    onNavigate?: () => void;
    'aria-label'?: string;
}

export function SectionLink({ to, children, onNavigate, ...props }: SectionLinkProps) {
    const handleClick = (event: MouseEvent) => {
        event.preventDefault();
        onNavigate?.();

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document
            .getElementById(to)
            ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    };

    return (
        <a href={`#${to}`} onClick={handleClick} {...props}>
            {children}
        </a>
    );
}
