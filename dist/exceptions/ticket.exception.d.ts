import { BaseException, ErrorDetail } from './base.exception';
export declare class TicketNotFoundException extends BaseException {
    constructor(ticketId: string);
}
export declare class UnauthorizedTicketAccessException extends BaseException {
    constructor(ticketId: string, userId: string);
}
export declare class InvalidTicketStatusException extends BaseException {
    constructor(currentStatus: string, validStatuses: string[]);
}
export declare class TicketValidationException extends BaseException {
    constructor(details: ErrorDetail[]);
}
export declare class DuplicateTicketException extends BaseException {
    constructor(title: string, userId: string);
}
export declare class SupervisorAssignmentException extends BaseException {
    constructor(propertyId: string);
}
