import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import UniqueEntityID from '../core/domain/UniqueEntityID';
import { API_VERSION } from '../core/utils/consts';
import { Als } from '../services/als/als.interface';

import { RegisterLogService } from '@/module/shared/domain/log/service/registerLog/registerLog.service';

// Cada visita e clique da landing já vira uma linha no banco; logar a requisição multiplicaria a escrita por 3.
const IGNORE_ROUTES = [`/v${API_VERSION}/site-interaction`];

const isTestEnvironment = process.env.NODE_ENV === 'test';

/** Chaves cujo valor nunca deve ser persistido em log (credenciais, tokens e dados pessoais). */
const SENSITIVE_KEYS = [
  'password',
  'senha',
  'token',
  'accesstoken',
  'refreshtoken',
  'eventtoken',
  'authorization',
  'phone',
];

/** Clona o valor mascarando recursivamente campos sensíveis antes de logar. */
function redactSensitive(value: any): any {
  if (value === null || value === undefined) return value;
  if (Buffer.isBuffer(value)) return '[BUFFER]';
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [
        key,
        SENSITIVE_KEYS.includes(key.toLowerCase()) ? '[REDACTED]' : redactSensitive(val),
      ]),
    );
  }
  return value;
}

@Injectable()
export class LogRequestInterceptor implements NestInterceptor {
  constructor(
    private readonly als: Als,
    private readonly registerLogService: RegisterLogService,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const { method, url, body, params, query } = context.switchToHttp().getRequest();
    const storedRequestId = this.als.getStore().requestId;

    // don't log routes as /health-check or selected routes
    const shouldLogRequest =
      String(url).startsWith(`/v${API_VERSION}`) && !IGNORE_ROUTES.includes(url) && !isTestEnvironment;

    const commonPayload = {
      requestId: storedRequestId ?? UniqueEntityID.create(),
      method,
    };

    if (!storedRequestId) {
      this.als.getStore().requestId = commonPayload.requestId;
    }

    if (shouldLogRequest)
      await this.registerLogService.execute({
        ...commonPayload,
        payload: { method, url, body: redactSensitive(body), params, query },
        service: 'LogRequestInterceptorRequest',
      });

    return next.handle().pipe(
      // log all success responses, errors are logged in the httpException.filter
      map(async (response) => {
        if (shouldLogRequest && method !== 'GET') {
          const payload =
            response instanceof StreamableFile ? { streamResponse: true } : redactSensitive(response);
          await this.registerLogService.execute({
            ...commonPayload,
            payload,
            service: 'LogRequestInterceptorResponse',
          });
        }

        return response;
      }),
    );
  }
}
