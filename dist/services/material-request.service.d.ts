import { Repository, DataSource } from 'typeorm';
import { MaterialRequest } from '../entities/material-request.entity';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { UpdateMaterialRequestStatusDto } from '../dto/update-material-request-status.dto';
import { MaterialRequestQueryDto } from '../dto/material-request-query.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';
export declare class MaterialRequestService {
    private readonly materialRequestRepository;
    private readonly ticketRepository;
    private readonly userRepository;
    private readonly dataSource;
    private readonly notificationService;
    constructor(materialRequestRepository: Repository<MaterialRequest>, ticketRepository: Repository<Ticket>, userRepository: Repository<User>, dataSource: DataSource, notificationService: NotificationService);
    createMaterialRequest(createDto: CreateMaterialRequestDto, requesterId: string): Promise<MaterialRequestResponseDto>;
    getMaterialRequests(queryDto: MaterialRequestQueryDto, currentUser?: User): Promise<{
        requests: MaterialRequestResponseDto[];
        total: number;
        page: number;
        limit: number;
    }>;
    getMaterialRequestById(id: string, currentUser?: User): Promise<MaterialRequestResponseDto>;
    updateMaterialRequestStatus(id: string, updateDto: UpdateMaterialRequestStatusDto, currentUser: User): Promise<MaterialRequestResponseDto>;
    deleteMaterialRequest(id: string, currentUser: User): Promise<void>;
    private validateStatusTransition;
    getMaterialRequestsByTicketId(ticketId: string): Promise<MaterialRequestResponseDto[]>;
    getMaterialRequestStats(currentUser: User): Promise<{
        total: number;
        requested: number;
        acknowledged: number;
        ordered: number;
        materialsReady: number;
        cancelled: number;
    }>;
    getUrgentRequests(currentUser: User): Promise<MaterialRequestResponseDto[]>;
    getProcurementAnalytics(currentUser: User): Promise<{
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
}
