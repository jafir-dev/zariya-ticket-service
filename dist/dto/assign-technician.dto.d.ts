export declare class AssignTechnicianRequest {
    technicianId: string;
    notes?: string;
}
export declare class AssignTechnicianResponse {
    success: boolean;
    ticketId: string;
    technicianId: string;
    technicianName: string;
    assignedAt: Date;
    status: string;
    notes?: string;
}
export declare class TechnicianResponse {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    activeAssignments: number;
    availability: 'AVAILABLE' | 'BUSY' | 'OFFLINE';
}
export declare class TechnicianListResponse {
    technicians: TechnicianResponse[];
    total: number;
}
