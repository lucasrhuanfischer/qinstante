export enum TrialStep {
    EMAIL = 'email',
    EVENT = 'event',
    CREATING = 'creating',
    SUCCESS = 'success',
    ERROR = 'error',
}

export interface TrialPayload {
    email: string;
    eventName: string;
    dates: [Date, Date];
    image?: File | null;
}
