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
export declare abstract class BaseException extends HttpException {
    private readonly errorCode;
    private readonly details;
    constructor(message: string, statusCode: HttpStatus, errorCode: string, details?: ErrorDetail[]);
    getErrorCode(): string;
    getDetails(): ErrorDetail[];
}
