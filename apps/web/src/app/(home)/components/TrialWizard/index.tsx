'use client';

import { Modal } from 'antd';
import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/ui';
import { TrialStep } from './types';
import { EmailStep } from './steps/EmailStep';
import { EventStep } from './steps/EventStep';
import { CreatingStep } from './steps/CreatingStep';
import { SuccessStep } from './steps/SuccessStep';
import { useTrialOnboarding } from './useTrialOnboarding';
import type { EventStepValues } from './schema';

interface TrialWizardProps {
    open: boolean;
    onClose: () => void;
}

export default function TrialWizard({ open, onClose }: TrialWizardProps) {
    const [step, setStep] = useState<TrialStep>(TrialStep.EMAIL);
    const [email, setEmail] = useState('');
    // Mantido no nível do wizard para preservar os dados ao "Tentar novamente".
    const [eventData, setEventData] = useState<Partial<EventStepValues>>({});
    const [coverImage, setCoverImage] = useState<File | null>(null);
    const { start, requestMagicLink, createdEvent } = useTrialOnboarding();

    // Reinicia o fluxo a cada abertura.
    useEffect(() => {
        if (open) {
            setStep(TrialStep.EMAIL);
            setEmail('');
            setEventData({});
            setCoverImage(null);
        }
    }, [open]);

    const handleEmail = (value: string) => {
        setEmail(value);
        setStep(TrialStep.EVENT);
    };

    const handleEvent = async (eventName: string, dates: [Date, Date]) => {
        setEventData({ eventName, dates });
        setStep(TrialStep.CREATING);
        const created = await start({ email, eventName, dates, image: coverImage });
        setStep(created ? TrialStep.SUCCESS : TrialStep.ERROR);
    };

    const isCreating = step === TrialStep.CREATING;

    return (
        <Modal
            open={open}
            onCancel={isCreating ? undefined : onClose}
            footer={null}
            centered
            maskClosable={!isCreating}
            closable={!isCreating}
            title={
                <span className="font-nanum-brush text-2xl text-matte-black dark:text-snow-white">
                    Qinstante
                </span>
            }
        >
            <div className="pt-2">
                {step === TrialStep.EMAIL && <EmailStep defaultEmail={email} onNext={handleEmail} />}
                {step === TrialStep.EVENT && (
                    <EventStep
                        defaultValues={eventData}
                        image={coverImage}
                        onImageChange={setCoverImage}
                        onBack={() => setStep(TrialStep.EMAIL)}
                        onNext={handleEvent}
                    />
                )}
                {step === TrialStep.CREATING && <CreatingStep />}
                {step === TrialStep.SUCCESS && createdEvent && (
                    <SuccessStep event={createdEvent} email={email} />
                )}
                {step === TrialStep.ERROR && (
                    <div className="flex flex-col gap-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Não foi possível criar seu evento agora. Se você já tem uma conta com este e-mail,
                            envie um link de acesso. Caso contrário, tente novamente.
                        </p>
                        <div className="flex flex-col gap-2">
                            <Button type="primary" onClick={() => setStep(TrialStep.EVENT)} className="w-full">
                                Tentar novamente
                            </Button>
                            <Button type="secondary" onClick={() => requestMagicLink(email)} className="w-full">
                                Receber link de acesso por e-mail
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
}
