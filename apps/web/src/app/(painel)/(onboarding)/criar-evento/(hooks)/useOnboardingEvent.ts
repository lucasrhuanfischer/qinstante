import { CreateEventRequest } from '@/lib/services/event';
import { useApi } from '@/shared/hooks';
import FormattedError from '@/shared/utils/helpers/formattedError';
import { useMutation } from '@tanstack/react-query';

export function useOnboardingEvent() {
    const { client } = useApi();

    const isSlugAvailable = async (slug: string) => {
        try {
            await client.eventService.findBySlug(slug);
            return false;
        } catch (error) {
            if (error instanceof FormattedError && error.status === 404) {
                return true;
            }
            throw error;
        }
    };

    const createEventMutation = useMutation({
        mutationFn: (data: CreateEventRequest) => client.eventService.create({ ...data, fromOnboarding: true }),
    });

    return { isSlugAvailable, createEventMutation };
}
