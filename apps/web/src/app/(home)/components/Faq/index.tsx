'use client';

import { MouseEvent } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import type { FaqItem } from '@/shared/seo/structuredData';

export default function Faq({ items }: { items: FaqItem[] }) {
    const { track } = useTrackInteraction();

    const handleQuestionClick = (event: MouseEvent<HTMLElement>) => {
        const isOpening = !event.currentTarget.closest('details')?.open;
        if (isOpening) track(SiteInteractionTypeEnum.FAQ_OPEN, SiteInteractionSourceEnum.FAQ);
    };

    return (
        <div className="flex w-full max-w-4xl flex-col gap-3">
            {items.map(({ question, answer }, index) => (
                <details
                    key={question}
                    name="faq"
                    open={index === 0}
                    className="group rounded-xl border border-soft-gold/30 bg-white dark:border-soft-gold-dark/30 dark:bg-matte-black"
                >
                    <summary
                        onClick={handleQuestionClick}
                        className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-5 py-4 font-montserrat font-semibold text-matte-black focus-visible:outline-2 focus-visible:outline-soft-gold-dark dark:text-snow-white dark:focus-visible:outline-soft-gold [&::-webkit-details-marker]:hidden"
                    >
                        <span>{question}</span>
                        <FaChevronDown
                            aria-hidden
                            className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <p className="px-5 pb-4 font-montserrat text-matte-black/80 dark:text-snow-white/80">
                        {answer}
                    </p>
                </details>
            ))}
        </div>
    );
}
