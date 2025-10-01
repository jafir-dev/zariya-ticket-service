import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
    timestamp: string;
    path?: string;
  };
}

export abstract class BaseException extends HttpException {
  private readonly errorCode: string;
  private readonly details: ErrorDetail[];

  constructor(
    message: string,
    statusCode: HttpStatus,
    errorCode: string,
    details: ErrorDetail[] = [],
  ) {
    const response: ErrorResponse = {
      success: false,
      error: {
        code: errorCode,
        message,
        details: details.length > 0 ? details : undefined,
        timestamp: new Date().toISOString(),
      },
    };

    super(response, statusCode);
    this.errorCode = errorCode;
    this.details = details;
  }

  getErrorCode(): string {
    return this.errorCode;
  }

  getDetails(): ErrorDetail[] {
    return this.details;
  }
}