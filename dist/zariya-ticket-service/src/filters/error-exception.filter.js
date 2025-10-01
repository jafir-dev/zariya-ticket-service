"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var ErrorExceptionFilter_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
const base_exception_1 = require("../exceptions/base.exception");
let ErrorExceptionFilter = ErrorExceptionFilter_1 = class ErrorExceptionFilter {
    constructor() {
        this.logger = new common_1.Logger(ErrorExceptionFilter_1.name);
    }
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        let status = common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        let errorResponse = {
            success: false,
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'An unexpected error occurred',
                timestamp: new Date().toISOString(),
                path: request.url,
            },
        };
        if (exception instanceof base_exception_1.BaseException) {
            status = exception.getStatus();
            const baseResponse = exception.getResponse();
            errorResponse = {
                ...baseResponse,
                error: {
                    ...baseResponse.error,
                    path: request.url,
                },
            };
            this.logger.warn(`Custom exception: ${exception.getErrorCode()} - ${exception.message}`);
        }
        else if (exception instanceof common_1.HttpException) {
            status = exception.getStatus();
            const httpResponse = exception.getResponse();
            errorResponse = {
                success: false,
                error: {
                    code: this.getErrorCodeFromStatus(status),
                    message: typeof httpResponse === 'string' ? httpResponse : httpResponse.message || 'HTTP error',
                    timestamp: new Date().toISOString(),
                    path: request.url,
                },
            };
            this.logger.warn(`HTTP exception: ${status} - ${errorResponse.error.message}`);
        }
        else {
            this.logger.error(`Unhandled exception: ${exception}`, exception instanceof Error ? exception.stack : undefined);
        }
        response.status(status).json(errorResponse);
    }
    getErrorCodeFromStatus(status) {
        switch (status) {
            case common_1.HttpStatus.BAD_REQUEST:
                return 'BAD_REQUEST';
            case common_1.HttpStatus.UNAUTHORIZED:
                return 'UNAUTHORIZED';
            case common_1.HttpStatus.FORBIDDEN:
                return 'FORBIDDEN';
            case common_1.HttpStatus.NOT_FOUND:
                return 'NOT_FOUND';
            case common_1.HttpStatus.CONFLICT:
                return 'CONFLICT';
            case common_1.HttpStatus.UNPROCESSABLE_ENTITY:
                return 'UNPROCESSABLE_ENTITY';
            case common_1.HttpStatus.TOO_MANY_REQUESTS:
                return 'RATE_LIMIT_EXCEEDED';
            case common_1.HttpStatus.INTERNAL_SERVER_ERROR:
                return 'INTERNAL_SERVER_ERROR';
            case common_1.HttpStatus.BAD_GATEWAY:
                return 'BAD_GATEWAY';
            case common_1.HttpStatus.SERVICE_UNAVAILABLE:
                return 'SERVICE_UNAVAILABLE';
            case common_1.HttpStatus.GATEWAY_TIMEOUT:
                return 'GATEWAY_TIMEOUT';
            default:
                return 'UNKNOWN_ERROR';
        }
    }
};
exports.ErrorExceptionFilter = ErrorExceptionFilter;
exports.ErrorExceptionFilter = ErrorExceptionFilter = ErrorExceptionFilter_1 = __decorate([
    (0, common_1.Catch)()
], ErrorExceptionFilter);
//# sourceMappingURL=error-exception.filter.js.map