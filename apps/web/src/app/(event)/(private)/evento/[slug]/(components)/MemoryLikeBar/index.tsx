'use client';

import { HeartIcon } from '@/shared/components/common/HeartIcon';
import { cn } from '@/shared/utils/helpers/cn';
import { formatLikes } from '@/shared/utils/helpers/formatLikes';

interface MemoryLikeBarProps {
    count: number;
    liked: boolean;
    isMine: boolean;
    onToggle: () => void;
}

export function MemoryLikeBar({ count, liked, isMine, onToggle }: MemoryLikeBarProps) {
    const label = isMine ? 'Você não pode curtir a sua própria foto' : liked ? 'Descurtir foto' : 'Curtir foto';

    return (
        <div className="flex items-center gap-1 rounded-full bg-black/50 py-0.5 pl-0.5 pr-4 text-snow-white">
            <button
                type="button"
                onClick={onToggle}
                disabled={isMine}
                aria-pressed={liked}
                aria-label={label}
                className="grid size-11 place-items-center rounded-full touch-manipulation transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
                <HeartIcon
                    key={liked ? 'liked' : 'not-liked'}
                    filled={liked}
                    className={cn(
                        'size-6',
                        liked ? 'text-error-500 motion-safe:animate-like-pop' : 'text-snow-white',
                        isMine && 'opacity-50',
                    )}
                />
            </button>
            <span className="text-sm font-semibold" aria-live="polite">
                {formatLikes(count, isMine ? 'Nenhuma curtida ainda' : undefined)}
            </span>
        </div>
    );
}
