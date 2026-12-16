import { HeartIcon } from '@/shared/components/common/HeartIcon';

export function LikeBurst() {
    return (
        <div className="grid h-full w-full place-items-center opacity-0 motion-safe:animate-like-burst">
            <HeartIcon filled className="size-24 text-snow-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]" />
        </div>
    );
}
