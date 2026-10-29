import axios from 'axios';

export const CONNECTION_ERROR_MESSAGE =
    'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

export default class FormattedError {
    public message: string;

    public status: number;

    public code?: string;

    public isNetworkError: boolean;

    constructor(error: unknown) {
        this.message = this.formatMessage(error);
        this.status = this.formatStatus(error);
        this.code = this.formatCode(error);
        this.isNetworkError = axios.isAxiosError(error) && !error.response;
    }

    static async create(error: unknown): Promise<FormattedError> {
        const formattedError = new FormattedError(error);

        if (formattedError.isBlobError(error)) {
            try {
                if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
                    const text = await error.response.data.text();
                    const errorData = JSON.parse(text);
                    formattedError.message = errorData.message || 'Erro no download';
                    formattedError.code = typeof errorData.code === 'string' ? errorData.code : undefined;
                }
            } catch {
                if (axios.isAxiosError(error)) {
                    formattedError.message = `${error.response?.status} - ${error.response?.statusText || 'Erro na requisição'}`;
                }
            }
        }

        return formattedError;
    }

    private isBlobError(error: unknown): boolean {
        return (
            axios.isAxiosError(error) &&
            error.config?.responseType === 'blob' &&
            error.response?.data instanceof Blob
        );
    }

    formatMessage(error: unknown): string {
        const fallbackMessage = 'Um erro inesperado aconteceu';

        if (error) {
            if (axios.isAxiosError(error)) {
                if (error.response) {
                    const responseError = error.response;

                    if (responseError.status === 413) {
                        return 'Tamanho do arquivo muito grande.';
                    }

                    if (responseError.data) {
                        if (responseError.data.message) {
                            if (Array.isArray(responseError.data.message)) {
                                return responseError.data.message.join(', ');
                            }
                            return responseError.data.message;
                        }

                        if (responseError.data.error) {
                            return responseError.data.error;
                        }

                        if (typeof responseError.data === 'string') {
                            return responseError.data;
                        }

                        if (typeof responseError.data === 'object') {
                            const errorText = JSON.stringify(responseError.data);
                            if (errorText !== '{}') {
                                return errorText;
                            }
                        }
                    }

                    return `${responseError.status} - ${responseError.statusText || 'Erro na requisição'}`;
                }

                return CONNECTION_ERROR_MESSAGE;
            }

            if (error instanceof Error) {
                return error.message;
            }
        }

        console.error(error);

        return fallbackMessage;
    }

    formatCode(error: unknown): string | undefined {
        if (axios.isAxiosError(error)) {
            const code = error.response?.data?.code;
            return typeof code === 'string' ? code : undefined;
        }

        return undefined;
    }

    formatStatus(error: unknown): number {
        const fallbackStatus = 500;

        if (error) {
            if (axios.isAxiosError(error)) {
                if (error.response) {
                    const responseError = error.response;

                    if (responseError.status) {
                        return responseError.status;
                    }
                }
            }
        }

        return fallbackStatus;
    }
}
