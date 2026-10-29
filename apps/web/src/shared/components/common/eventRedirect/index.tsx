import { cn } from '@/shared/utils';
import { Box, Button, Paragraph, Title } from '../../ui';
import { EVENT_REDIRECT_SECONDS } from '@/shared/consts/event';
import { useEffect, useState } from 'react';

const DEFAULT_MESSAGE =
    'Infelizmente o evento em que você está tentando acessar não está mais disponível no momento ou você não tem permissão para acessá-lo.';

interface EventRedirectProps {
    seconds?: number;
    className?: string;
    message?: string;
}

export default function EventRedirect({
    seconds = EVENT_REDIRECT_SECONDS,
    className,
    message = DEFAULT_MESSAGE,
}: EventRedirectProps) {
    const [countdown, setCountdown] = useState(seconds);

    useEffect(() => {
        const interval = setInterval(() => setCountdown(countdown - 1), 1000);
        if (countdown === 0) {
            window.location.href = '/';
        }
        return () => clearInterval(interval);
    }, [countdown]);

    return (
        <div
            className={cn(
                'flex h-screen w-screen items-center justify-center bg-white dark:bg-matte-black',
                className,
            )}
        >
            <Box className="flex flex-col items-center gap-4 max-w-3/4">
                <Title className="text-sm text-matte-black dark:text-snow-white text-center">{message}</Title>

                <Paragraph className="text-sm text-matte-black dark:text-snow-white">
                    Você será redirecionado em {countdown}...
                </Paragraph>

                <Button type="primary" onClick={() => (window.location.href = '/')}>
                    Voltar para a página inicial
                </Button>
            </Box>
        </div>
    );
}
