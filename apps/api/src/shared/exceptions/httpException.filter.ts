import { ExceptionFilter, Catch, ArgumentsHost, HttpStatus, HttpException } from '@nestjs/common';
import { AxiosError } from 'axios';

import { API_VERSION } from '../core/utils/consts';

import LogError from '@/module/shared/domain/log/logError';
import { RegisterLogService } from '@/module/shared/domain/log/service/registerLog/registerLog.service';
import GenericAppError from '@/shared/core/logic/genericAppError';
import GenericErrors from '@/shared/core/logic/genericErrors';

const isTestEnvironment = process.env.NODE_ENV === 'test';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly registerLogService: RegisterLogService) {}

  async catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const url = request.url;

    const shouldLogError = !isTestEnvironment && String(url).startsWith(`/v${API_VERSION}`);

    let message: string | object = 'Erro interno do servidor';
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string | undefined;

    if (exception instanceof GenericAppError) {
      message = exception.message;
      statusCode = GenericErrors.getStatusCode(exception);
      code = exception.code;
    }

    if (exception instanceof HttpException) {
      message =
        typeof exception.getResponse() === 'object'
          ? Array.isArray(exception.getResponse())
            ? exception.getResponse()
            : (exception.getResponse() as { message: string }).message
          : String(exception.getResponse());
      statusCode = exception.getStatus();
    }

    if (exception instanceof AxiosError) {
      // Não repassa o corpo de erro do serviço externo ao cliente (pode vazar
      // detalhes internos) e garante um status válido mesmo sem `response` (timeout/conexão).
      message = 'Não foi possível processar essa ação com um serviço externo';
      statusCode = exception.response?.status ?? HttpStatus.BAD_GATEWAY;
    }

    if (shouldLogError) {
      try {
        const logError = LogError.create(exception);

        await this.registerLogService.execute({
          payload: { statusCode, message },
          logError,
        });
      } catch (error) {
        console.error(error);
      }
    }

    response.status(statusCode).send({ message, statusCode, ...(code && { code }) });
  }
}
