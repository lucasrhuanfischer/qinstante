'use client';

import useEvent from '@/shared/context/EventContext';
import { useMemoryStore } from '@/shared/store/useMemory';
import { Alert } from '@/shared/components/form';
import { GuestCover } from '../(components)/GuestCover';
import { GuestChallenges } from '../(components)/GuestChallenges';

export default function GuestHomePage() {
    const { event } = useEvent();
    const { isUploading, error } = useMemoryStore(state => ({
        isUploading: state.isUploading,
        error: state.error,
    }));

    return (
        <div className="flex flex-col">
            <GuestCover event={event} />

            {event?.description && (
                <p className="whitespace-pre-line break-words px-4 pb-1 pt-3.5 text-[13px] leading-normal text-gray-500 dark:text-gray-400">
                    {event.description}
                </p>
            )}

            {error && (
                <div className="px-4 pt-3">
                    <Alert message={error} type="error" />
                </div>
            )}

            <GuestChallenges hidden={isUploading} />
        </div>
    );
}
