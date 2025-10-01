import { Ticket } from './ticket.entity';
import { TicketAssignment } from './assignment.entity';
import { MaterialRequest } from './material-request.entity';
export declare enum UserRole {
    TENANT = "TENANT",
    BUILDING_OWNER = "BUILDING_OWNER",
    FMC_HEAD = "FMC_HEAD",
    SUPERVISOR = "SUPERVISOR",
    TECHNICIAN = "TECHNICIAN",
    PROCUREMENT = "PROCUREMENT",
    VENDOR = "VENDOR",
    ADMIN = "ADMIN"
}
export declare class User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    createdAt: Date;
    updatedAt: Date;
    createdTickets: Ticket[];
    assignedTickets: Ticket[];
    supervisedTickets: Ticket[];
    supervisorAssignments: TicketAssignment[];
    technicianAssignments: TicketAssignment[];
    materialRequests: MaterialRequest[];
}
