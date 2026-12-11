'use client';

import { MemoryPreview } from '../MemoryPreview';
import { useGuestUpload } from '../../(hooks)/useGuestUpload';

export function GuestUpload() {
    const { submit, cancel, isPending } = useGuestUpload();

    return <MemoryPreview isLoading={isPending} onSubmit={submit} onCancel={cancel} />;
}
