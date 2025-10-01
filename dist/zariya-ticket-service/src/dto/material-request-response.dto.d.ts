import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';
export declare class MaterialRequestResponseDto {
    id: string;
    ticketId: string;
    requestedBy: string;
    title: string;
    description?: string;
    quantity: number;
    unit: string;
    unitPrice?: number;
    totalCost?: number;
    status: MaterialRequestStatus;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
    constructor(materialRequest: MaterialRequest);
}
