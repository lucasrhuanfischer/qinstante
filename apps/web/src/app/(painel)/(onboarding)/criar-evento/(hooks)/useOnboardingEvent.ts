import { CreateEventRequest } from '@/lib/services/event';
import { useApi } from '@/shared/hooks';
import { EventStatusEnum } from '@/shared/types/dtos';
import FormattedError from '@/shared/utils/helpers/formattedError';
import { useMutation, useQuery } from '@tanstack/react-query';

export const ONBOARDING_CREATED_EVENT_QUERY_KEY = 'onboarding_created_event_query_key';
export const ONBOARDING_EVENT_PLAN_QUERY_KEY = 'onboarding_event_plan_query_key';

const PAYMENT_POLLING_INTERVAL_MS = 5 * 1000;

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

    const validateCouponMutation = useMutation({
        mutationFn: async (code: string) => {
            if (!('couponService' in client)) {
                throw new Error('Cupom indisponível');
            }

            const { data } = await client.couponService.validate(code);
            return data;
        },
    });

    const useCreatedEvent = (id?: string) =>
        useQuery({
            queryKey: [ONBOARDING_CREATED_EVENT_QUERY_KEY, id],
            queryFn: async () => {
                try {
                    const { data } = await client.eventService.syncPayment(id!);
                    return data;
                } catch {
                    const { data } = await client.eventService.findById(id!);
                    return data;
                }
            },
            enabled: !!id,
            refetchInterval: query =>
                query.state.data?.status === EventStatusEnum.PENDING_PAYMENT
                    ? PAYMENT_POLLING_INTERVAL_MS
                    : false,
            refetchIntervalInBackground: true,
            refetchOnWindowFocus: true,
        });

    const useEventPlan = (enabled: boolean) =>
        useQuery({
            queryKey: [ONBOARDING_EVENT_PLAN_QUERY_KEY],
            queryFn: async () => {
                if (!('planService' in client)) {
                    throw new Error('Plano indisponível');
                }

                const { data } = await client.planService.findEventPlan();
                return data;
            },
            enabled,
            staleTime: 5 * 60 * 1000,
        });

    return { isSlugAvailable, createEventMutation, validateCouponMutation, useCreatedEvent, useEventPlan };
}
