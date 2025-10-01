import { HttpStatus } from '@nestjs/common';
import { BaseException, ErrorDetail } from './base.exception';

export class TicketNotFoundException extends BaseException {
  constructor(ticketId: string) {
    super(
      `Ticket with ID ${ticketId} not found`,
      HttpStatus.NOT_FOUND,
      'TICKET_NOT_FOUND',
      [{ field: 'id', message: `Ticket ${ticketId} does not exist`, code: 'INVALID_TICKET_ID' }],
    );
  }
}

export class UnauthorizedTicketAccessException extends BaseException {
  constructor(ticketId: string, userId: string) {
    super(
      'Access denied to ticket',
      HttpStatus.FORBIDDEN,
      'TICKET_ACCESS_DENIED',
      [
        { field: 'ticketId', message: `User ${userId} does not have access to ticket ${ticketId}`, code: 'ACCESS_DENIED' },
      ],
    );
  }
}

export class InvalidTicketStatusException extends BaseException {
  constructor(currentStatus: string, validStatuses: string[]) {
    super(
      `Invalid ticket status transition`,
      HttpStatus.BAD_REQUEST,
      'INVALID_TICKET_STATUS',
      [
        {
          field: 'status',
          message: `Cannot transition from ${currentStatus}. Valid statuses: ${validStatuses.join(', ')}`,
          code: 'INVALID_STATUS_TRANSITION',
        },
      ],
    );
  }
}

export class TicketValidationException extends BaseException {
  constructor(details: ErrorDetail[]) {
    super(
      'Ticket validation failed',
      HttpStatus.BAD_REQUEST,
      'TICKET_VALIDATION_ERROR',
      details,
    );
  }
}

export class DuplicateTicketException extends BaseException {
  constructor(title: string, userId: string) {
    super(
      'Duplicate ticket detected',
      HttpStatus.CONFLICT,
      'DUPLICATE_TICKET',
      [
        {
          field: 'title',
          message: `A ticket with similar title "${title}" already exists`,
          code: 'DUPLICATE_TITLE',
        },
      ],
    );
  }
}

export class SupervisorAssignmentException extends BaseException {
  constructor(propertyId: string) {
    super(
      'Failed to assign supervisor',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'SUPERVISOR_ASSIGNMENT_FAILED',
      [
        {
          field: 'propertyId',
          message: `Could not assign supervisor for property ${propertyId}`,
          code: 'ASSIGNMENT_FAILED',
        },
      ],
    );
  }
}