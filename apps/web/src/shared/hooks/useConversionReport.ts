import { useQuery } from '@tanstack/react-query';
import client from '@/lib/clients/client';
import { FindConversionReportRequest } from '@/lib/services/siteInteraction';

export const CONVERSION_REPORT = 'conversion_report';

export default function useConversionReport(period: FindConversionReportRequest) {
    return useQuery({
        queryKey: [CONVERSION_REPORT, period],
        queryFn: async () => {
            const { data } = await client.siteInteractionService.findConversionReport(period);
            return data;
        },
        placeholderData: previousData => previousData,
    });
}
