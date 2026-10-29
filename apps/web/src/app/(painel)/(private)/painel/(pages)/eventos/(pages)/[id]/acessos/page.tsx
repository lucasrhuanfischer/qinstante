'use client';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { Container, Title, Paragraph, Button, Box, PopConfirm, Helper } from '@/shared/components/ui';
import ResponsiveImage from '@/shared/components/ui/responsiveImage';
import { DownloadOutlined, QrcodeOutlined, CopyOutlined, LinkOutlined } from '@ant-design/icons';
import { useClientRouter, useQRCode, useRedirect } from '@/shared/hooks';
import { formatDate } from '@/shared/utils';
import Image from 'next/image';
import { useAlert } from '@/shared/hooks';

import { useEventPage } from '../../../(store)/useEventPage';
import { TrialBanner } from '@/shared/components/common/TrialBanner';
import { EventStatusEnum } from '@/shared/types/dtos';

const HelperSection = () => (
    <Box className="p-2">
        <Title className="text-lg font-semibold text-matte-black dark:text-snow-white mb-3">
            Como usar o QR Code
        </Title>
        <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
                1. Faça o download do QR Code no formato desejado
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
                2. Imprima e distribua pelos locais do seu evento
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
                3. Os convidados escaneiam o QR Code para acessar o evento
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
                4. As fotos serão automaticamente organizadas na sua conta
            </p>
        </div>
    </Box>
);

export default function EventAccessesPage() {
    const { event } = useEventPage();

    const { currentDomain } = useClientRouter();
    const { redirect } = useRedirect();
    const { successAlert } = useAlert();

    const isTrial = !!event?.isTrial;

    const handlePublishTrial = () => {
        window.location.href = `/painel/eventos/${event?.id}/confirmar-pagamento`;
    };

    const qrCodeUrl = event?.guestAccess?.url
        ? `${currentDomain}/evento${event.guestAccess.url}`
        : `${currentDomain}/evento/${event?.slug}`;

    const {
        qrCodeDataUrl,
        isLoading: qrCodeLoading,
        downloadQRCode,
    } = useQRCode({
        text: qrCodeUrl,
        width: 256,
        height: 256,
    });

    const handleDownloadPNG = () => {
        const filename = `${event?.name?.toLowerCase().replace(/\s+/g, '-')}-qrcode.png`;
        downloadQRCode(filename);
    };

    const handleGoToQRCodeUrl = () => {
        redirect(qrCodeUrl);
    };

    const handleCopyUrl = async () => {
        try {
            await navigator.clipboard.writeText(qrCodeUrl);
            successAlert('URL copiada para a área de transferência!');
        } catch (err) {
            console.error('Erro ao copiar URL:', err);
        }
    };

    return (
        <>
            <PageBreadcrumb
                pageTitle="Acessos"
                breadcrumbItems={[{ label: 'Eventos', href: '/painel/eventos' }]}
            />
            <Container
                title="Acessos"
                subTitle={<Helper message={<HelperSection />} placement="left" />}
                className="mt-2"
            >
                {event && (
                    <div className="space-y-6">
                        {isTrial && (
                            <TrialBanner
                                onPublish={handlePublishTrial}
                                isPaymentPending={event.status === EventStatusEnum.PENDING_PAYMENT}
                            />
                        )}

                        <Box className="p-6 bg-white dark:bg-matte-black rounded-lg">
                            <div className="flex flex-col md:flex-row gap-6 items-center ">
                                <div className="flex-1 flex flex-col justify-center items-center gap-2 min-w-0">
                                    {event.file?.url && (
                                        <div className="w-32 h-32">
                                            <ResponsiveImage
                                                src={event.file?.url}
                                                alt={`imagem do evento ${event.name}`}
                                                width={32}
                                                height={32}
                                            />
                                        </div>
                                    )}
                                    <Title className="text-2xl font-bold  mb-2">{event.name}</Title>

                                    {event.description && (
                                        <Paragraph className="text-gray-600 dark:text-gray-400 mb-3">
                                            {event.description}
                                        </Paragraph>
                                    )}

                                    <div className="flex flex-col items-center gap-4 text-sm text-gray-500 dark:text-gray-500 md:flex-col">
                                        <div className="flex items-center gap-1">
                                            <span className="font-medium">Data de início:</span>
                                            <span>{formatDate(event.startAt)}</span>
                                        </div>
                                        {event.endAt && (
                                            <div className="flex items-center gap-1">
                                                <span className="font-medium">Data de término:</span>
                                                <span>{formatDate(event.endAt)}</span>
                                            </div>
                                        )}
                                        {event.availableUntil && event.availableUntil !== event.endAt && (
                                            <div className="flex items-center gap-1">
                                                <span className="font-medium">Disponível até:</span>
                                                <span>{formatDate(event.availableUntil)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Box>

                        <Box className="p-6 bg-white dark:bg-matte-black rounded-lg">
                            <div className="space-y-6">
                                <div className="flex justify-center">
                                    <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                                        {qrCodeLoading ? (
                                            <div className="w-60 h-60 bg-gray-100 flex items-center justify-center rounded">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-600"></div>
                                            </div>
                                        ) : qrCodeDataUrl ? (
                                            <Image
                                                src={qrCodeDataUrl}
                                                alt="QR Code do evento"
                                                width={240}
                                                height={240}
                                                className="rounded"
                                            />
                                        ) : (
                                            <div className="w-60 h-60 bg-gray-100 flex items-center justify-center rounded">
                                                <QrcodeOutlined className="text-6xl text-gray-400" />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row justify-center gap-3">
                                    <Button
                                        type="primary"
                                        icon={<DownloadOutlined />}
                                        onClick={handleDownloadPNG}
                                        loading={qrCodeLoading}
                                        disabled={!qrCodeDataUrl}
                                    >
                                        Download QR Code
                                    </Button>

                                    <Button
                                        className="px-10"
                                        type="secondary"
                                        icon={<CopyOutlined />}
                                        onClick={handleCopyUrl}
                                    >
                                        Copiar URL
                                    </Button>
                                </div>

                                <div className="text-center hover:cursor-pointer hover:opacity-80 transition-opacity duration-300">
                                    <PopConfirm
                                        title="Ir para o link do QRCode?"
                                        placement="bottom"
                                        onConfirm={handleGoToQRCodeUrl}
                                    >
                                        <div className="inline-flex items-center gap-2 p-3 ">
                                            <LinkOutlined className="text-soft-gold dark:text-soft-gold" />
                                            <Paragraph className="text-sm text-soft-gold dark:text-soft-gold font-mono break-all">
                                                {qrCodeUrl}
                                            </Paragraph>
                                        </div>
                                    </PopConfirm>
                                </div>
                            </div>
                        </Box>
                    </div>
                )}
            </Container>
        </>
    );
}
