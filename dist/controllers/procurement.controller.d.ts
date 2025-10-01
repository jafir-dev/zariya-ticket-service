import { User } from '../entities/user.entity';
import { MaterialRequestService } from '../services/material-request.service';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { UpdateMaterialRequestStatusDto } from '../dto/update-material-request-status.dto';
import { MaterialRequestQueryDto } from '../dto/material-request-query.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';
export declare class ProcurementController {
    private readonly materialRequestService;
    constructor(materialRequestService: MaterialRequestService);
    getMaterialRequests(queryDto: MaterialRequestQueryDto, req: {
        user: User;
    }): Promise<{
        requests: MaterialRequestResponseDto[];
        total: number;
        page: number;
        limit: number;
    }>;
    getMaterialRequestById(id: string, req: {
        user: User;
    }): Promise<MaterialRequestResponseDto>;
    getMaterialRequestStats(req: {
        user: User;
    }): Promise<{
        total: number;
        requested: number;
        acknowledged: number;
        ordered: number;
        materialsReady: number;
        cancelled: number;
    }>;
    getDashboardData(req: {
        user: User;
    }): Promise<{
        stats: {
            total: number;
            requested: number;
            acknowledged: number;
            ordered: number;
            materialsReady: number;
            cancelled: number;
        };
        recentRequests: MaterialRequestResponseDto[];
        urgentRequests: MaterialRequestResponseDto[];
    }>;
    getAnalytics(req: {
        user: User;
    }): Promise<{
        avgProcessingTime: number;
        topMaterials: {
            materialName: string;
            requestCount: number;
        }[];
        monthlyTrend: {
            month: string;
            count: number;
        }[];
    }>;
    createMaterialRequest(createDto: CreateMaterialRequestDto, req: {
        user: User;
    }): Promise<MaterialRequestResponseDto>;
    updateMaterialRequestStatus(id: string, updateDto: UpdateMaterialRequestStatusDto, req: {
        user: User;
    }): Promise<MaterialRequestResponseDto>;
    deleteMaterialRequest(id: string, req: {
        user: User;
    }): Promise<{
        message: string;
    }>;
    getMaterialRequestsByTicketId(ticketId: string): Promise<MaterialRequestResponseDto[]>;
}
