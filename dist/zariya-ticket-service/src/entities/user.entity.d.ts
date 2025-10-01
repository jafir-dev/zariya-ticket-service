import { Ticket } from './ticket.entity';
import { TicketAssignment } from './assignment.entity';
import { MaterialRequest } from './material-request.entity';
import { Invoice } from './invoice.entity';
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
    get fullName(): string;
    createdTickets: Ticket[];
    assignedTickets: Ticket[];
    supervisedTickets: Ticket[];
    supervisorAssignments: TicketAssignment[];
    technicianAssignments: TicketAssignment[];
    vendorAssignments: TicketAssignment[];
    materialRequests: MaterialRequest[];
    invoicesAsTenant: Invoice[];
    invoicesAsSupervisor: Invoice[];
    vendorProfile?: User;
}
