import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Like, FindManyOptions, LessThan } from 'typeorm';
import { MaterialRequest, MaterialRequestStatus } from '../entities/material-request.entity';
import { CreateMaterialRequestDto } from '../dto/create-material-request.dto';
import { UpdateMaterialRequestStatusDto } from '../dto/update-material-request-status.dto';
import { MaterialRequestQueryDto } from '../dto/material-request-query.dto';
import { MaterialRequestResponseDto } from '../dto/material-request-response.dto';
import { Ticket } from '../entities/ticket.entity';
import { User } from '../entities/user.entity';
import { NotificationService } from './notification.service';

@Injectable()
export class MaterialRequestService {
  constructor(
    @InjectRepository(MaterialRequest)
    private readonly materialRequestRepository: Repository<MaterialRequest>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notificationService: NotificationService,
  ) {}

  async createMaterialRequest(
    createDto: CreateMaterialRequestDto,
    requesterId: string,
  ): Promise<MaterialRequestResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify ticket exists and user has access
      const ticket = await this.ticketRepository.findOne({
        where: { id: createDto.ticketId },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      // Verify requester exists
      const requester = await this.userRepository.findOne({
        where: { id: requesterId },
      });

      if (!requester) {
        throw new NotFoundException('Requester not found');
      }

      // Check if user has permission to create material request for this ticket
      const canCreateRequest =
        ticket.creatorId === requesterId ||
        ticket.supervisorId === requesterId ||
        ticket.assigneeId === requesterId;

      if (!canCreateRequest) {
        throw new ForbiddenException('You do not have permission to create material requests for this ticket');
      }

      // Create material request
      const materialRequest = this.materialRequestRepository.create({
        ...createDto,
        requestedBy: requesterId,
        totalCost: createDto.unitPrice && createDto.quantity
          ? createDto.unitPrice * createDto.quantity
          : undefined,
      });

      const savedRequest = await queryRunner.manager.save(materialRequest);

      await queryRunner.commitTransaction();

      // Send notification for new material request
      await this.notificationService.sendRequestCreatedNotification(savedRequest);

      return new MaterialRequestResponseDto(savedRequest);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getMaterialRequests(
    queryDto: MaterialRequestQueryDto,
    currentUser?: User,
  ): Promise<{ requests: MaterialRequestResponseDto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 20, status, ticketId, requestedBy } = queryDto;

    const whereConditions: any = {};

    if (status) {
      whereConditions.status = status;
    }

    if (ticketId) {
      whereConditions.ticketId = ticketId;
    }

    if (requestedBy) {
      whereConditions.requestedBy = requestedBy;
    }

    // If user is not a procurement user, only show requests they have access to
    if (currentUser && currentUser.role !== 'PROCUREMENT') {
      // For supervisors, show requests from their tickets
      if (currentUser.role === 'SUPERVISOR') {
        const supervisedTicketIds = await this.ticketRepository
          .find({
            where: { supervisorId: currentUser.id },
            select: ['id'],
          })
          .then(tickets => tickets.map(t => t.id));

        whereConditions.ticketId = supervisedTicketIds;
      } else {
        // For other roles, only show their own requests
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

    const responseDtos = requests.map(request => new MaterialRequestResponseDto(request));

    return {
      requests: responseDtos,
      total,
      page,
      limit,
    };
  }

  async getMaterialRequestById(id: string, currentUser?: User): Promise<MaterialRequestResponseDto> {
    const request = await this.materialRequestRepository.findOne({
      where: { id },
      relations: ['ticket', 'requester'],
    });

    if (!request) {
      throw new NotFoundException('Material request not found');
    }

    // Check if user has permission to view this request
    if (currentUser && currentUser.role !== 'PROCUREMENT') {
      const canView =
        request.requestedBy === currentUser.id ||
        request.ticket.creatorId === currentUser.id ||
        request.ticket.supervisorId === currentUser.id ||
        request.ticket.assigneeId === currentUser.id;

      if (!canView) {
        throw new ForbiddenException('You do not have permission to view this material request');
      }
    }

    return new MaterialRequestResponseDto(request);
  }

  async updateMaterialRequestStatus(
    id: string,
    updateDto: UpdateMaterialRequestStatusDto,
    currentUser: User,
  ): Promise<MaterialRequestResponseDto> {
    const request = await this.materialRequestRepository.findOne({
      where: { id },
      relations: ['ticket', 'requester'],
    });

    if (!request) {
      throw new NotFoundException('Material request not found');
    }

    // Only procurement users can update status
    if (currentUser.role !== 'PROCUREMENT') {
      throw new ForbiddenException('Only procurement users can update material request status');
    }

    // Validate status transition
    this.validateStatusTransition(request.status, updateDto.status);

    const oldStatus = request.status;

    // Update the request
    Object.assign(request, {
      status: updateDto.status,
      notes: updateDto.notes ? `${request.notes || ''}\n${updateDto.notes}`.trim() : request.notes,
    });

    const updatedRequest = await this.materialRequestRepository.save(request);

    // Send notifications based on status change
    if (oldStatus !== updateDto.status) {
      // Send status update notification
      await this.notificationService.sendStatusUpdateNotification(
        updatedRequest,
        oldStatus,
        currentUser.id,
      );

      // Send special "Materials Ready" notification
      if (updateDto.status === MaterialRequestStatus.MATERIALS_READY) {
        await this.notificationService.sendMaterialsReadyNotification(updatedRequest);
      }
    }

    return new MaterialRequestResponseDto(updatedRequest);
  }

  async deleteMaterialRequest(id: string, currentUser: User): Promise<void> {
    const request = await this.materialRequestRepository.findOne({
      where: { id },
      relations: ['ticket', 'requester'],
    });

    if (!request) {
      throw new NotFoundException('Material request not found');
    }

    // Only the requester or procurement users can delete requests
    const canDelete =
      currentUser.role === 'PROCUREMENT' ||
      request.requestedBy === currentUser.id;

    if (!canDelete) {
      throw new ForbiddenException('You do not have permission to delete this material request');
    }

    // Only allow deletion of requests in certain statuses
    if (request.status === MaterialRequestStatus.ORDERED ||
        request.status === MaterialRequestStatus.MATERIALS_READY) {
      throw new ConflictException('Cannot delete material request that has been ordered or is ready');
    }

    await this.materialRequestRepository.remove(request);
  }

  private validateStatusTransition(currentStatus: MaterialRequestStatus, newStatus: MaterialRequestStatus): void {
    const validTransitions: Record<MaterialRequestStatus, MaterialRequestStatus[]> = {
      [MaterialRequestStatus.REQUESTED]: [
        MaterialRequestStatus.ACKNOWLEDGED,
        MaterialRequestStatus.CANCELLED,
      ],
      [MaterialRequestStatus.ACKNOWLEDGED]: [
        MaterialRequestStatus.ORDERED,
        MaterialRequestStatus.CANCELLED,
      ],
      [MaterialRequestStatus.ORDERED]: [
        MaterialRequestStatus.MATERIALS_READY,
        MaterialRequestStatus.CANCELLED,
      ],
      [MaterialRequestStatus.MATERIALS_READY]: [],
      [MaterialRequestStatus.CANCELLED]: [],
    };

    const allowedTransitions = validTransitions[currentStatus];
    if (!allowedTransitions.includes(newStatus)) {
      throw new ConflictException(
        `Cannot transition from ${currentStatus} to ${newStatus}. Valid transitions are: ${allowedTransitions.join(', ')}`
      );
    }
  }

  async getMaterialRequestsByTicketId(ticketId: string): Promise<MaterialRequestResponseDto[]> {
    const requests = await this.materialRequestRepository.find({
      where: { ticketId },
      relations: ['ticket', 'requester'],
      order: { createdAt: 'DESC' },
    });

    return requests.map(request => new MaterialRequestResponseDto(request));
  }

  async getMaterialRequestStats(currentUser: User): Promise<{
    total: number;
    requested: number;
    acknowledged: number;
    ordered: number;
    materialsReady: number;
    cancelled: number;
  }> {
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
        case MaterialRequestStatus.REQUESTED:
          stats.requested = parseInt(count);
          break;
        case MaterialRequestStatus.ACKNOWLEDGED:
          stats.acknowledged = parseInt(count);
          break;
        case MaterialRequestStatus.ORDERED:
          stats.ordered = parseInt(count);
          break;
        case MaterialRequestStatus.MATERIALS_READY:
          stats.materialsReady = parseInt(count);
          break;
        case MaterialRequestStatus.CANCELLED:
          stats.cancelled = parseInt(count);
          break;
      }
    });

    return stats;
  }

  async getUrgentRequests(currentUser: User): Promise<MaterialRequestResponseDto[]> {
    const whereConditions = currentUser.role === 'PROCUREMENT' ? {} : { requestedBy: currentUser.id };

    // Get requests that are urgent (older than 2 days and not fulfilled)
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    const urgentRequests = await this.materialRequestRepository.find({
      where: {
        ...whereConditions,
        status: MaterialRequestStatus.REQUESTED,
        createdAt: LessThan(twoDaysAgo),
      },
      relations: ['ticket', 'requester'],
      order: { createdAt: 'ASC' },
      take: 10,
    });

    return urgentRequests.map(request => new MaterialRequestResponseDto(request));
  }

  async getProcurementAnalytics(currentUser: User): Promise<{
    avgProcessingTime: number;
    topMaterials: { materialName: string; requestCount: number }[];
    monthlyTrend: { month: string; count: number }[];
  }> {
    const whereConditions = currentUser.role === 'PROCUREMENT' ? {} : { requestedBy: currentUser.id };

    // Get average processing time (from requested to acknowledged/ordered)
    const processingTimeQuery = await this.materialRequestRepository
      .createQueryBuilder('request')
      .select('AVG(TIMESTAMPDIFF(HOUR, request.createdAt, request.updatedAt))', 'avgTime')
      .where('request.status IN (:...statuses)', {
        statuses: [MaterialRequestStatus.ACKNOWLEDGED, MaterialRequestStatus.ORDERED, MaterialRequestStatus.MATERIALS_READY],
      })
      .andWhere(whereConditions)
      .getRawOne();

    // Get top requested materials
    const topMaterials = await this.materialRequestRepository
      .createQueryBuilder('request')
      .select('request.materialName', 'materialName')
      .addSelect('COUNT(*)', 'requestCount')
      .where(whereConditions)
      .groupBy('request.materialName')
      .orderBy('requestCount', 'DESC')
      .limit(10)
      .getRawMany();

    // Get monthly trend for the last 6 months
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
      avgProcessingTime: parseFloat(processingTimeQuery.avgTime || '0'),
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
}