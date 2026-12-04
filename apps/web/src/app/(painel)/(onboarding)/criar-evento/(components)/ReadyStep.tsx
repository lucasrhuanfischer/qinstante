import { Button } from '@/shared/components/ui';
import { useAlert, useClientRouter, useQRCode } from '@/shared/hooks';
import { EventDTO } from '@/shared/types/dtos';
import { CopyOutlined, DownloadOutlined, WhatsAppOutlined } from '@ant-design/icons';
import Image from 'next/image';
import { ReactNode } from 'react';
import { DayChecklist } from './DayChecklist';
import { VenueGuide } from './VenueGuide';

interface ReadyStepProps {
    event: EventDTO;
    firstName?: string;
}

const CARD_CLASS =
    'flex flex-col gap-4 rounded-2xl border border-gray bg-white p-5 shadow-theme-xs dark:border-white/10 dark:bg-matte-black-contrast sm:p-8';

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
    return (
        <section className={CARD_CLASS}>
            <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold text-matte-black dark:text-snow-white">{title}</h2>
                {subtitle && <p className="text-sm text-gray-600 dark:text-white/60">{subtitle}</p>}
            </div>
            {children}
        </section>
    );
}

export function ReadyStep({ event, firstName }: ReadyStepProps) {
    const { currentDomain } = useClientRouter();
    const { successAlert, errorAlert } = useAlert();

    const guestUrl = event.guestAccess?.url
        ? `${currentDomain}/evento${event.guestAccess.url}`
        : `${currentDomain}/evento/${event.slug}`;

    const { qrCodeDataUrl, isLoading: isQrLoading, downloadQRCode } = useQRCode({ text: guestUrl, width: 512 });

    const whatsappText = `Envie suas fotos de ${event.name}: ${guestUrl}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(guestUrl);
            successAlert('Link copiado');
        } catch {
            errorAlert('Não foi possível copiar o link');
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <section className={`${CARD_CLASS} items-center text-center`}>
                <span className="rounded-full bg-champagne px-3 py-1 text-xs font-semibold text-champagne-dark dark:bg-soft-gold-dark/20 dark:text-soft-gold">
                    {event.payment ? 'Pagamento confirmado' : 'Evento criado'}
                </span>
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-semibold text-matte-black break-words dark:text-snow-white sm:text-3xl">
                        {event.name} está no ar!
                    </h1>
                    <p className="text-sm text-gray-600 dark:text-white/60 sm:text-base">
                        Este é o QR code do seu evento. Quem escanear entra direto para enviar fotos.
                    </p>
                </div>

                <div className="rounded-2xl border border-gray bg-white p-3 dark:border-white/10">
                    {qrCodeDataUrl && !isQrLoading ? (
                        <Image
                            src={qrCodeDataUrl}
                            alt={`QR code do evento ${event.name}`}
                            width={220}
                            height={220}
                            className="h-[200px] w-[200px] sm:h-[220px] sm:w-[220px]"
                        />
                    ) : (
                        <div className="h-[200px] w-[200px] animate-pulse rounded bg-gray sm:h-[220px] sm:w-[220px]" />
                    )}
                </div>

                <div className="flex w-full max-w-md items-center gap-2 rounded-xl bg-snow-white p-2 pl-3 dark:bg-matte-black">
                    <code className="min-w-0 flex-1 truncate text-left text-sm text-matte-black dark:text-white/80">
                        {guestUrl.replace(/^https?:\/\//, '')}
                    </code>
                    <Button type="secondary" size="small" icon={<CopyOutlined />} onClick={handleCopy}>
                        Copiar
                    </Button>
                </div>

                <div className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
                    <Button
                        type="primary"
                        icon={<DownloadOutlined />}
                        onClick={() => downloadQRCode(`${event.slug}-qrcode.png`)}
                        disabled={!qrCodeDataUrl}
                    >
                        Baixar para imprimir
                    </Button>
                    <Button
                        type="secondary"
                        icon={<WhatsAppOutlined />}
                        href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Enviar no WhatsApp
                    </Button>
                </div>
            </section>

            <Section
                title="Onde colocar os QR codes"
                subtitle="Exemplo de salão. Quanto mais pontos, mais fotos chegam."
            >
                <VenueGuide />
                <blockquote className="rounded-xl border-l-4 border-soft-gold bg-snow-white p-4 text-sm italic text-matte-black dark:bg-matte-black dark:text-white/80">
                    “Aponte a câmera e compartilhe suas fotos da festa com a gente.”
                    <span className="mt-1 block text-xs not-italic text-gray-500 dark:text-white/50">
                        Frase sugerida para as plaquinhas.
                    </span>
                </blockquote>
            </Section>

            <Section title="Checklist do grande dia">
                <DayChecklist />
            </Section>

            <section className="flex flex-col items-center gap-3 rounded-2xl bg-champagne/50 p-6 text-center dark:bg-soft-gold-dark/10 sm:p-8">
                <h2 className="text-xl font-semibold text-matte-black dark:text-snow-white">
                    Tenha uma festa inesquecível{firstName ? `, ${firstName}` : ''}!
                </h2>
                <p className="text-sm text-gray-600 dark:text-white/60">
                    As fotos começam a chegar assim que o primeiro convidado escanear o QR code.
                </p>
                <div className="mt-2 flex w-full max-w-md flex-col gap-3 sm:flex-row">
                    <Button type="primary" className="flex-1" href={`/painel/eventos/${event.id}/apresentar`}>
                        Abrir modo apresentação
                    </Button>
                    <Button type="secondary" className="flex-1" href="/painel">
                        Ir para o painel
                    </Button>
                </div>
            </section>
        </div>
    );
}
