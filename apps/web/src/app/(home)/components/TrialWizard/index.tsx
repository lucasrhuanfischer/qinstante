'use client';

import { Modal } from 'antd';
import { useEffect, useState } from 'react';
import { TrialStep } from './types';
import { EmailStep } from './steps/EmailStep';
import { EventStep } from './steps/EventStep';
import { CreatingStep } from './steps/CreatingStep';
import { SuccessStep } from './steps/SuccessStep';
import { ErrorStep } from './steps/ErrorStep';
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
    const { start, createdEvent, error, errorCode, isAccountCreated } = useTrialOnboarding();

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
                        canGoBack={!isAccountCreated}
                        onBack={() => setStep(TrialStep.EMAIL)}
                        onNext={handleEvent}
                    />
                )}
                {step === TrialStep.CREATING && <CreatingStep />}
                {step === TrialStep.SUCCESS && createdEvent && (
                    <SuccessStep event={createdEvent} email={email} />
                )}
                {step === TrialStep.ERROR && (
                    <ErrorStep
                        email={email}
                        error={error}
                        errorCode={errorCode}
                        onRetry={() => setStep(TrialStep.EVENT)}
                        onChangeEmail={() => setStep(TrialStep.EMAIL)}
                    />
                )}
            </div>
        </Modal>
    );
}
