import Image from 'next/image';
import { cn } from '@/shared/utils/helpers/cn';

export type SceneName =
    | 'cake'
    | 'candles'
    | 'coffee'
    | 'couple'
    | 'dance-floor'
    | 'debutante'
    | 'flowers'
    | 'party'
    | 'selfie'
    | 'stage'
    | 'team'
    | 'toast';

interface SceneProps {
    name: SceneName;
    className?: string;
}

export function Scene({ name, className }: SceneProps) {
    return (
        <Image
            src={`/images/home/scenes/${name}.svg`}
            alt=""
            width={400}
            height={300}
            unoptimized
            className={cn('size-full object-cover', className)}
        />
    );
}
