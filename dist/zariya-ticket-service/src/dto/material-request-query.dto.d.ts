import { MaterialRequestStatus } from '../entities/material-request.entity';
export declare class MaterialRequestQueryDto {
    status?: MaterialRequestStatus;
    ticketId?: string;
    requestedBy?: string;
    page?: number;
    limit?: number;
}
