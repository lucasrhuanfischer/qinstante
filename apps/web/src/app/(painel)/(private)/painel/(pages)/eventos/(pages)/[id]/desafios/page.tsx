'use client';

import Link from 'next/link';
import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { useEventPage } from '../../../(store)/useEventPage';
import { ChallengePrizeForm } from './(components)/ChallengePrizeForm';
import { ChallengeList } from './(components)/ChallengeList';
import { ChallengeRanking } from './(components)/ChallengeRanking';

export default function EventChallengesPage() {
    const { event } = useEventPage();

    if (!event) return null;

    return (
        <>
            <PageBreadcrumb
                pageTitle="Desafios e ranking"
                breadcrumbItems={[{ label: 'Eventos', href: '/painel/eventos' }]}
            />

            <div className="flex flex-col gap-4">
                {!event.challengesEnabled && (
                    <div className="rounded-xl border border-blue-light-500 bg-blue-light-50 p-4 text-sm text-gray-700 dark:border-blue-light-500/40 dark:bg-blue-light-500/15 dark:text-white/80">
                        Os desafios estão desligados. Os convidados não veem desafios nem ranking.{' '}
                        <Link
                            href={`/painel/eventos/${event.id}/editar`}
                            className="font-semibold text-soft-gold underline dark:text-soft-gold-dark"
                        >
                            Ligar na edição do evento
                        </Link>
                    </div>
                )}

                <ChallengePrizeForm key={event.id} event={event} />
                <ChallengeList eventId={event.id} mode={event.challengeMode} />
                <ChallengeRanking eventId={event.id} />
            </div>
        </>
    );
}
