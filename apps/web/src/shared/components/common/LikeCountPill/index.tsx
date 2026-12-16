import { cn } from '@/shared/utils/helpers/cn';
import { formatLikeCount } from '@/shared/utils/helpers/formatLikes';
import { HeartIcon } from '../HeartIcon';

interface LikeCountPillProps {
    count: number;
    liked?: boolean;
    className?: string;
}

export function LikeCountPill({ count, liked = false, className }: LikeCountPillProps) {
    if (count < 1) return null;

    return (
        <span
            role="img"
            aria-label={formatLikeCount(count)}
            className={cn(
                'absolute bottom-[5px] right-[5px] z-20 flex items-center gap-[3px] rounded-full bg-matte-black/70 px-1.5 py-[2px] text-[11px] font-semibold leading-4 text-snow-white backdrop-blur-sm dark:ring-1 dark:ring-white/10',
                className,
            )}
        >
            <HeartIcon filled className={cn('size-3', liked ? 'text-error-500' : 'text-snow-white')} />
            {count}
        </span>
    );
}
