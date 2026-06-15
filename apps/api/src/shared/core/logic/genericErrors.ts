/* eslint-disable @typescript-eslint/no-namespace */

import { HttpStatus } from '@nestjs/common';

import GenericAppError from './genericAppError';

namespace GenericErrors {
  export function getStatusCode(error: GenericAppError): HttpStatus {
    if (error instanceof GenericErrors.NotFound) {
      return HttpStatus.NOT_FOUND;
    }
    if (error instanceof GenericErrors.NotCreated) {
      return HttpStatus.FORBIDDEN;
    }
    if (error instanceof GenericErrors.NotAuthorized) {
      return HttpStatus.UNAUTHORIZED;
    }
    if (error instanceof GenericErrors.Unexpected) {
      return HttpStatus.INTERNAL_SERVER_ERROR;
    }
    if (error instanceof GenericErrors.InvalidParam) {
      return HttpStatus.BAD_REQUEST;
    }
    if (error instanceof GenericErrors.Conflict) {
      return HttpStatus.CONFLICT;
    }
    if (error instanceof GenericErrors.BadGateway) {
      return HttpStatus.BAD_GATEWAY;
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  export class NotFound extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Não foi possível encontrar a entidade no momento.', code);
    }
  }

  export class NotCreated extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Não foi possível criar a instância da entidade no momento.', code);
    }
  }

  export class NotAuthorized extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Sem permissão para executar essa ação.', code);
    }
  }

  export class Unexpected extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Não foi possível realizar a requisição', code);
    }
  }

  export class InvalidParam extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Verifique os campos da requisição', code);
    }
  }

  export class Conflict extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Entidade já cadastrada', code);
    }
  }

  export class BadGateway extends GenericAppError {
    constructor(message?: string, code?: string) {
      super(message || 'Não foi possível processar essa ação', code);
    }
  }
}

export default GenericErrors;
