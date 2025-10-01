"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseException = void 0;
const common_1 = require("@nestjs/common");
class BaseException extends common_1.HttpException {
    constructor(message, statusCode, errorCode, details = []) {
        const response = {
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
    getErrorCode() {
        return this.errorCode;
    }
    getDetails() {
        return this.details;
    }
}
exports.BaseException = BaseException;
//# sourceMappingURL=base.exception.js.map