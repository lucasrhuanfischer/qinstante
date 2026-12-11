import { cn } from '@/shared/utils/helpers/cn';

interface IconProps {
    className?: string;
}

function StrokeIcon({ className, children }: IconProps & { children: React.ReactNode }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={cn('size-[18px] shrink-0', className)}
        >
            {children}
        </svg>
    );
}

export function CameraIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
        </StrokeIcon>
    );
}

export function UploadIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M12 15V4M7 9l5-5 5 5M4 20h16" />
        </StrokeIcon>
    );
}

export function GridIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </StrokeIcon>
    );
}

export function HomeIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />
        </StrokeIcon>
    );
}

export function TrophyIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6" />
        </StrokeIcon>
    );
}

export function CalendarIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <rect x="4" y="5" width="16" height="15" rx="2" />
            <path d="M4 10h16M9 3v4M15 3v4" />
        </StrokeIcon>
    );
}

export function ChevronRightIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M9 6l6 6-6 6" />
        </StrokeIcon>
    );
}

export function CloseIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M6 6l12 12M18 6L6 18" />
        </StrokeIcon>
    );
}

export function GiftIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <rect x="3" y="9" width="18" height="12" rx="1.5" />
            <path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9c3 0 6 0 6-1.5S14 5 12 9" />
        </StrokeIcon>
    );
}

export function RefreshIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
        </StrokeIcon>
    );
}

export function CheckIcon({ className }: IconProps) {
    return (
        <StrokeIcon className={className}>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
        </StrokeIcon>
    );
}
