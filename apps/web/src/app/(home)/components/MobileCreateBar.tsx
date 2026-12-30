'use client';

import { useEffect, useState } from 'react';
import { SiteInteractionSourceEnum } from '@/shared/types/dtos/analytics';
import { cn } from '@/shared/utils/helpers/cn';
import { CreateEventLink } from './CreateEventLink';
import { HomeSectionId } from './homeSections';

const HERO_ID: HomeSectionId = 'inicio';

export function MobileCreateBar() {
    const [isHeroVisible, setIsHeroVisible] = useState(true);

    useEffect(() => {
        const hero = document.getElementById(HERO_ID);
        if (!hero) return;

        const observer = new IntersectionObserver(([entry]) => setIsHeroVisible(entry.isIntersecting));
        observer.observe(hero);

        return () => observer.disconnect();
    }, []);

    return (
        <div
            className={cn(
                'sticky bottom-0 z-40 border-t border-soft-gold/30 bg-white px-4 py-2.5 transition-transform motion-reduce:transition-none dark:bg-matte-black sm:hidden',
                isHeroVisible && 'invisible translate-y-full',
            )}
        >
            <CreateEventLink source={SiteInteractionSourceEnum.MOBILE_BAR} className="w-full" />
        </div>
    );
}
