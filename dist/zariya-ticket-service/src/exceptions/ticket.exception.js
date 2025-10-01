"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SupervisorAssignmentException = exports.DuplicateTicketException = exports.TicketValidationException = exports.InvalidTicketStatusException = exports.UnauthorizedTicketAccessException = exports.TicketNotFoundException = void 0;
const common_1 = require("@nestjs/common");
const base_exception_1 = require("./base.exception");
class TicketNotFoundException extends base_exception_1.BaseException {
    constructor(ticketId) {
        super(`Ticket with ID ${ticketId} not found`, common_1.HttpStatus.NOT_FOUND, 'TICKET_NOT_FOUND', [{ field: 'id', message: `Ticket ${ticketId} does not exist`, code: 'INVALID_TICKET_ID' }]);
    }
}
exports.TicketNotFoundException = TicketNotFoundException;
class UnauthorizedTicketAccessException extends base_exception_1.BaseException {
    constructor(ticketId, userId) {
        super('Access denied to ticket', common_1.HttpStatus.FORBIDDEN, 'TICKET_ACCESS_DENIED', [
            { field: 'ticketId', message: `User ${userId} does not have access to ticket ${ticketId}`, code: 'ACCESS_DENIED' },
        ]);
    }
}
exports.UnauthorizedTicketAccessException = UnauthorizedTicketAccessException;
class InvalidTicketStatusException extends base_exception_1.BaseException {
    constructor(currentStatus, validStatuses) {
        super(`Invalid ticket status transition`, common_1.HttpStatus.BAD_REQUEST, 'INVALID_TICKET_STATUS', [
            {
                field: 'status',
                message: `Cannot transition from ${currentStatus}. Valid statuses: ${validStatuses.join(', ')}`,
                code: 'INVALID_STATUS_TRANSITION',
            },
        ]);
    }
}
exports.InvalidTicketStatusException = InvalidTicketStatusException;
class TicketValidationException extends base_exception_1.BaseException {
    constructor(details) {
        super('Ticket validation failed', common_1.HttpStatus.BAD_REQUEST, 'TICKET_VALIDATION_ERROR', details);
    }
}
exports.TicketValidationException = TicketValidationException;
class DuplicateTicketException extends base_exception_1.BaseException {
    constructor(title, userId) {
        super('Duplicate ticket detected', common_1.HttpStatus.CONFLICT, 'DUPLICATE_TICKET', [
            {
                field: 'title',
                message: `A ticket with similar title "${title}" already exists`,
                code: 'DUPLICATE_TITLE',
            },
        ]);
    }
}
exports.DuplicateTicketException = DuplicateTicketException;
class SupervisorAssignmentException extends base_exception_1.BaseException {
    constructor(propertyId) {
        super('Failed to assign supervisor', common_1.HttpStatus.INTERNAL_SERVER_ERROR, 'SUPERVISOR_ASSIGNMENT_FAILED', [
            {
                field: 'propertyId',
                message: `Could not assign supervisor for property ${propertyId}`,
                code: 'ASSIGNMENT_FAILED',
            },
        ]);
    }
}
exports.SupervisorAssignmentException = SupervisorAssignmentException;
//# sourceMappingURL=ticket.exception.js.map