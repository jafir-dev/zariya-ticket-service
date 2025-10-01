"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialRequestService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const material_request_entity_1 = require("../entities/material-request.entity");
const material_request_response_dto_1 = require("../dto/material-request-response.dto");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const notification_service_1 = require("./notification.service");
let MaterialRequestService = class MaterialRequestService {
    constructor(materialRequestRepository, ticketRepository, userRepository, dataSource, notificationService) {
        this.materialRequestRepository = materialRequestRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.dataSource = dataSource;
        this.notificationService = notificationService;
    }
    async createMaterialRequest(createDto, requesterId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const ticket = await this.ticketRepository.findOne({
                where: { id: createDto.ticketId },
            });
            if (!ticket) {
                throw new common_1.NotFoundException('Ticket not found');
            }
            const requester = await this.userRepository.findOne({
                where: { id: requesterId },
            });
            if (!requester) {
                throw new common_1.NotFoundException('Requester not found');
            }
            const canCreateRequest = ticket.creatorId === requesterId ||
                ticket.supervisorId === requesterId ||
                ticket.assigneeId === requesterId;
            if (!canCreateRequest) {
                throw new common_1.ForbiddenException('You do not have permission to create material requests for this ticket');
            }
            const materialRequest = this.materialRequestRepository.create({
                ...createDto,
                requestedBy: requesterId,
                totalCost: createDto.unitPrice && createDto.quantity
                    ? createDto.unitPrice * createDto.quantity
                    : undefined,
            });
            const savedRequest = await queryRunner.manager.save(materialRequest);
            await queryRunner.commitTransaction();
            await this.notificationService.sendRequestCreatedNotification(savedRequest);
            return new material_request_response_dto_1.MaterialRequestResponseDto(savedRequest);
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async getMaterialRequests(queryDto, currentUser) {
        const { page = 1, limit = 20, status, ticketId, requestedBy } = queryDto;
        const whereConditions = {};
        if (status) {
            whereConditions.status = status;
        }
        if (ticketId) {
            whereConditions.ticketId = ticketId;
        }
        if (requestedBy) {
            whereConditions.requestedBy = requestedBy;
        }
        if (currentUser && currentUser.role !== 'PROCUREMENT') {
            if (currentUser.role === 'SUPERVISOR') {
                const supervisedTicketIds = await this.ticketRepository
                    .find({
                    where: { supervisorId: currentUser.id },
                    select: ['id'],
                })
                    .then(tickets => tickets.map(t => t.id));
                whereConditions.ticketId = supervisedTicketIds;
            }
            else {
                whereConditions.requestedBy = currentUser.id;
            }
        }
        const [requests, total] = await this.materialRequestRepository.findAndCount({
            where: whereConditions,
            relations: ['ticket', 'requester'],
            order: { createdAt: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });
        const responseDtos = requests.map(request => new material_request_response_dto_1.MaterialRequestResponseDto(request));
        return {
            requests: responseDtos,
            total,
            page,
            limit,
        };
    }
    async getMaterialRequestById(id, currentUser) {
        const request = await this.materialRequestRepository.findOne({
            where: { id },
            relations: ['ticket', 'requester'],
        });
        if (!request) {
            throw new common_1.NotFoundException('Material request not found');
        }
        if (currentUser && currentUser.role !== 'PROCUREMENT') {
            const canView = request.requestedBy === currentUser.id ||
                request.ticket.creatorId === currentUser.id ||
                request.ticket.supervisorId === currentUser.id ||
                request.ticket.assigneeId === currentUser.id;
            if (!canView) {
                throw new common_1.ForbiddenException('You do not have permission to view this material request');
            }
        }
        return new material_request_response_dto_1.MaterialRequestResponseDto(request);
    }
    async updateMaterialRequestStatus(id, updateDto, currentUser) {
        const request = await this.materialRequestRepository.findOne({
            where: { id },
            relations: ['ticket', 'requester'],
        });
        if (!request) {
            throw new common_1.NotFoundException('Material request not found');
        }
        if (currentUser.role !== 'PROCUREMENT') {
            throw new common_1.ForbiddenException('Only procurement users can update material request status');
        }
        this.validateStatusTransition(request.status, updateDto.status);
        const oldStatus = request.status;
        Object.assign(request, {
            status: updateDto.status,
            notes: updateDto.notes ? `${request.notes || ''}\n${updateDto.notes}`.trim() : request.notes,
        });
        const updatedRequest = await this.materialRequestRepository.save(request);
        if (oldStatus !== updateDto.status) {
            await this.notificationService.sendStatusUpdateNotification(updatedRequest, oldStatus, currentUser.id);
            if (updateDto.status === material_request_entity_1.MaterialRequestStatus.MATERIALS_READY) {
                await this.notificationService.sendMaterialsReadyNotification(updatedRequest);
            }
        }
        return new material_request_response_dto_1.MaterialRequestResponseDto(updatedRequest);
    }
    async deleteMaterialRequest(id, currentUser) {
        const request = await this.materialRequestRepository.findOne({
            where: { id },
            relations: ['ticket', 'requester'],
        });
        if (!request) {
            throw new common_1.NotFoundException('Material request not found');
        }
        const canDelete = currentUser.role === 'PROCUREMENT' ||
            request.requestedBy === currentUser.id;
        if (!canDelete) {
            throw new common_1.ForbiddenException('You do not have permission to delete this material request');
        }
        if (request.status === material_request_entity_1.MaterialRequestStatus.ORDERED ||
            request.status === material_request_entity_1.MaterialRequestStatus.MATERIALS_READY) {
            throw new common_1.ConflictException('Cannot delete material request that has been ordered or is ready');
        }
        await this.materialRequestRepository.remove(request);
    }
    validateStatusTransition(currentStatus, newStatus) {
        const validTransitions = {
            [material_request_entity_1.MaterialRequestStatus.REQUESTED]: [
                material_request_entity_1.MaterialRequestStatus.ACKNOWLEDGED,
                material_request_entity_1.MaterialRequestStatus.CANCELLED,
            ],
            [material_request_entity_1.MaterialRequestStatus.ACKNOWLEDGED]: [
                material_request_entity_1.MaterialRequestStatus.ORDERED,
                material_request_entity_1.MaterialRequestStatus.CANCELLED,
            ],
            [material_request_entity_1.MaterialRequestStatus.ORDERED]: [
                material_request_entity_1.MaterialRequestStatus.MATERIALS_READY,
                material_request_entity_1.MaterialRequestStatus.CANCELLED,
            ],
            [material_request_entity_1.MaterialRequestStatus.MATERIALS_READY]: [],
            [material_request_entity_1.MaterialRequestStatus.CANCELLED]: [],
        };
        const allowedTransitions = validTransitions[currentStatus];
        if (!allowedTransitions.includes(newStatus)) {
            throw new common_1.ConflictException(`Cannot transition from ${currentStatus} to ${newStatus}. Valid transitions are: ${allowedTransitions.join(', ')}`);
        }
    }
    async getMaterialRequestsByTicketId(ticketId) {
        const requests = await this.materialRequestRepository.find({
            where: { ticketId },
            relations: ['ticket', 'requester'],
            order: { createdAt: 'DESC' },
        });
        return requests.map(request => new material_request_response_dto_1.MaterialRequestResponseDto(request));
    }
    async getMaterialRequestStats(currentUser) {
        const whereConditions = currentUser.role === 'PROCUREMENT' ? {} : { requestedBy: currentUser.id };
        const [total, statusCounts] = await Promise.all([
            this.materialRequestRepository.count({ where: whereConditions }),
            this.materialRequestRepository
                .createQueryBuilder('request')
                .select('request.status', 'status')
                .addSelect('COUNT(*)', 'count')
                .where(whereConditions)
                .groupBy('request.status')
                .getRawMany(),
        ]);
        const stats = {
            total,
            requested: 0,
            acknowledged: 0,
            ordered: 0,
            materialsReady: 0,
            cancelled: 0,
        };
        statusCounts.forEach(({ status, count }) => {
            switch (status) {
                case material_request_entity_1.MaterialRequestStatus.REQUESTED:
                    stats.requested = parseInt(count);
                    break;
                case material_request_entity_1.MaterialRequestStatus.ACKNOWLEDGED:
                    stats.acknowledged = parseInt(count);
                    break;
                case material_request_entity_1.MaterialRequestStatus.ORDERED:
                    stats.ordered = parseInt(count);
                    break;
                case material_request_entity_1.MaterialRequestStatus.MATERIALS_READY:
                    stats.materialsReady = parseInt(count);
                    break;
                case material_request_entity_1.MaterialRequestStatus.CANCELLED:
                    stats.cancelled = parseInt(count);
                    break;
            }
        });
        return stats;
    }
    async getUrgentRequests(currentUser) {
        const whereConditions = currentUser.role === 'PROCUREMENT' ? {} : { requestedBy: currentUser.id };
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        const urgentRequests = await this.materialRequestRepository.find({
            where: {
                ...whereConditions,
                status: material_request_entity_1.MaterialRequestStatus.REQUESTED,
                createdAt: (0, typeorm_2.LessThan)(twoDaysAgo),
            },
            relations: ['ticket', 'requester'],
            order: { createdAt: 'ASC' },
            take: 10,
        });
        return urgentRequests.map(request => new material_request_response_dto_1.MaterialRequestResponseDto(request));
    }
    async getProcurementAnalytics(currentUser) {
        const whereConditions = currentUser.role === 'PROCUREMENT' ? {} : { requestedBy: currentUser.id };
        const processingTimeQuery = await this.materialRequestRepository
            .createQueryBuilder('request')
            .select('AVG(TIMESTAMPDIFF(HOUR, request.createdAt, request.updatedAt))', 'avgTime')
            .where('request.status IN (:...statuses)', {
            statuses: [material_request_entity_1.MaterialRequestStatus.ACKNOWLEDGED, material_request_entity_1.MaterialRequestStatus.ORDERED, material_request_entity_1.MaterialRequestStatus.MATERIALS_READY],
        })
            .andWhere(whereConditions)
            .getRawOne();
        const topMaterials = await this.materialRequestRepository
            .createQueryBuilder('request')
            .select('request.materialName', 'materialName')
            .addSelect('COUNT(*)', 'requestCount')
            .where(whereConditions)
            .groupBy('request.materialName')
            .orderBy('requestCount', 'DESC')
            .limit(10)
            .getRawMany();
        const monthlyTrend = await this.materialRequestRepository
            .createQueryBuilder('request')
            .select("DATE_FORMAT(request.createdAt, '%Y-%m')", 'month')
            .addSelect('COUNT(*)', 'count')
            .where(whereConditions)
            .andWhere('request.createdAt >= :sixMonthsAgo', {
            sixMonthsAgo: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000),
        })
            .groupBy('month')
            .orderBy('month', 'ASC')
            .getRawMany();
        return {
            avgProcessingTime: parseFloat(processingTimeQuery.avgTime || 0).toFixed(2),
            topMaterials: topMaterials.map(item => ({
                materialName: item.materialName,
                requestCount: parseInt(item.requestCount),
            })),
            monthlyTrend: monthlyTrend.map(item => ({
                month: item.month,
                count: parseInt(item.count),
            })),
        };
    }
};
exports.MaterialRequestService = MaterialRequestService;
exports.MaterialRequestService = MaterialRequestService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(material_request_entity_1.MaterialRequest)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        notification_service_1.NotificationService])
], MaterialRequestService);
//# sourceMappingURL=material-request.service.js.map