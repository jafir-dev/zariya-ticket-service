import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { Ticket } from '../entities/ticket.entity';
import { User, UserRole } from '../entities/user.entity';
import { TicketStatus } from '../entities/ticket.entity';
import { AssignmentStatus } from '../entities/assignment.entity';
import { VendorService } from '../../../zariya-user-service/src/services/vendor.service';
import { VendorNotificationService } from './vendor-notification.service';

@Injectable()
export class AssignmentService {
  private readonly logger = new Logger(AssignmentService.name);

  constructor(
    @InjectRepository(TicketAssignment)
    private readonly assignmentRepository: Repository<TicketAssignment>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly vendorService: VendorService,
    private readonly vendorNotificationService: VendorNotificationService,
  ) {}

  async getTechnicianAssignments(
    technicianId: string,
    status?: AssignmentStatus,
    page: number = 1,
    limit: number = 10
  ): Promise<{ assignments: TicketAssignment[]; total: number }> {
    this.logger.log(`Fetching assignments for technician ${technicianId}`);

    const skip = (page - 1) * limit;

    const queryBuilder = this.assignmentRepository.createQueryBuilder('assignment')
      .leftJoinAndSelect('assignment.ticket', 'ticket')
      .leftJoinAndSelect('assignment.supervisor', 'supervisor')
      .leftJoinAndSelect('assignment.technician', 'technician')
      .where('assignment.technicianId = :technicianId', { technicianId });

    if (status) {
      queryBuilder.andWhere('assignment.status = :status', { status });
    }

    const total = await queryBuilder.getCount();
    queryBuilder
      .orderBy('assignment.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const assignments = await queryBuilder.getMany();

    return { assignments, total };
  }

  async acceptAssignment(assignmentId: string, technicianId: string): Promise<TicketAssignment> {
    this.logger.log(`Technician ${technicianId} accepting assignment ${assignmentId}`);

    const assignment = await this.validateAssignmentAccess(assignmentId, technicianId);

    if (assignment.status !== AssignmentStatus.PENDING) {
      throw new BadRequestException(`Cannot accept assignment with status ${assignment.status}`);
    }

    // Update assignment status
    assignment.status = AssignmentStatus.ACCEPTED;
    const updatedAssignment = await this.assignmentRepository.save(assignment);

    // Update ticket status
    const ticket = assignment.ticket;
    ticket.status = TicketStatus.IN_PROGRESS;
    await this.ticketRepository.save(ticket);

    this.logger.log(`Assignment ${assignmentId} accepted by technician ${technicianId}`);
    return updatedAssignment;
  }

  async declineAssignment(
    assignmentId: string,
    technicianId: string,
    reason?: string
  ): Promise<TicketAssignment> {
    this.logger.log(`Technician ${technicianId} declining assignment ${assignmentId}`);

    const assignment = await this.validateAssignmentAccess(assignmentId, technicianId);

    if (assignment.status !== AssignmentStatus.PENDING) {
      throw new BadRequestException(`Cannot decline assignment with status ${assignment.status}`);
    }

    // Update assignment status and notes
    assignment.status = AssignmentStatus.DECLINED;
    if (reason) {
      assignment.notes = `${assignment.notes || ''}\n\nDecline reason: ${reason}`.trim();
    }

    const updatedAssignment = await this.assignmentRepository.save(assignment);

    // Update ticket status back to NEW for reassignment
    const ticket = assignment.ticket;
    ticket.status = TicketStatus.NEW;
    ticket.assigneeId = null;
    await this.ticketRepository.save(ticket);

    this.logger.log(`Assignment ${assignmentId} declined by technician ${technicianId}`);
    return updatedAssignment;
  }

  async getAssignmentHistory(technicianId: string, page: number = 1, limit: number = 10): Promise<{
    assignments: TicketAssignment[];
    total: number;
    stats: {
      total: number;
      completed: number;
      declined: number;
      avgCompletionTime: number;
    };
  }> {
    this.logger.log(`Fetching assignment history for technician ${technicianId}`);

    const skip = (page - 1) * limit;

    const queryBuilder = this.assignmentRepository.createQueryBuilder('assignment')
      .leftJoinAndSelect('assignment.ticket', 'ticket')
      .leftJoinAndSelect('assignment.supervisor', 'supervisor')
      .where('assignment.technicianId = :technicianId', { technicianId })
      .orderBy('assignment.createdAt', 'DESC');

    const total = await queryBuilder.getCount();
    queryBuilder.skip(skip).take(limit);

    const assignments = await queryBuilder.getMany();

    // Calculate statistics
    const stats = await this.calculateAssignmentStats(technicianId);

    return { assignments, total, stats };
  }

  async reassignTicket(
    ticketId: string,
    newTechnicianId: string,
    supervisorId: string,
    notes?: string
  ): Promise<TicketAssignment> {
    this.logger.log(`Reassigning ticket ${ticketId} to technician ${newTechnicianId}`);

    // Validate ticket exists and belongs to supervisor
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId, supervisorId },
      relations: ['supervisor']
    });

    if (!ticket) {
      throw new BadRequestException('Ticket not found or access denied');
    }

    // Validate new technician exists
    const newTechnician = await this.userRepository.findOne({
      where: { id: newTechnicianId, role: UserRole.TECHNICIAN }
    });

    if (!newTechnician) {
      throw new BadRequestException('New technician not found');
    }

    // Check if new technician has capacity
    const currentAssignments = await this.getActiveAssignmentCount(newTechnicianId);
    if (currentAssignments >= 5) {
      throw new ConflictException('Technician has reached maximum assignment capacity');
    }

    // Cancel any existing pending assignments for this ticket
    await this.cancelPendingAssignments(ticketId);

    // Create new assignment
    const newAssignment = this.assignmentRepository.create({
      ticketId,
      technicianId: newTechnicianId,
      supervisorId,
      status: AssignmentStatus.PENDING,
      notes: notes || `Reassigned from previous technician`
    });

    const savedAssignment = await this.assignmentRepository.save(newAssignment);

    // Update ticket
    ticket.assigneeId = newTechnicianId;
    ticket.status = TicketStatus.ASSIGNED;
    await this.ticketRepository.save(ticket);

    this.logger.log(`Ticket ${ticketId} reassigned to technician ${newTechnicianId}`);
    return savedAssignment;
  }

  async cancelAssignment(assignmentId: string, supervisorId: string, reason?: string): Promise<void> {
    this.logger.log(`Supervisor ${supervisorId} canceling assignment ${assignmentId}`);

    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId, supervisorId },
      relations: ['ticket']
    });

    if (!assignment) {
      throw new BadRequestException('Assignment not found or access denied');
    }

    if (assignment.status !== AssignmentStatus.PENDING) {
      throw new BadRequestException('Can only cancel pending assignments');
    }

    // Update assignment status
    assignment.status = AssignmentStatus.DECLINED;
    if (reason) {
      assignment.notes = `${assignment.notes || ''}\n\nCancelled by supervisor: ${reason}`.trim();
    }
    await this.assignmentRepository.save(assignment);

    // Update ticket status
    const ticket = assignment.ticket;
    ticket.status = TicketStatus.NEW;
    ticket.assigneeId = null;
    await this.ticketRepository.save(ticket);

    this.logger.log(`Assignment ${assignmentId} cancelled by supervisor ${supervisorId}`);
  }

  private async validateAssignmentAccess(assignmentId: string, technicianId: string): Promise<TicketAssignment> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId, technicianId },
      relations: ['ticket']
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found or access denied');
    }

    return assignment;
  }

  private async calculateAssignmentStats(technicianId: string): Promise<{
    total: number;
    completed: number;
    declined: number;
    avgCompletionTime: number;
  }> {
    const assignments = await this.assignmentRepository.find({
      where: { technicianId },
      relations: ['ticket']
    });

    const total = assignments.length;
    const completed = assignments.filter(a =>
      a.ticket.status === TicketStatus.COMPLETED && a.status === AssignmentStatus.ACCEPTED
    ).length;
    const declined = assignments.filter(a => a.status === AssignmentStatus.DECLINED).length;

    // Calculate average completion time (in hours)
    const completedAssignments = assignments.filter(a =>
      a.ticket.status === TicketStatus.COMPLETED && a.status === AssignmentStatus.ACCEPTED
    );

    let avgCompletionTime = 0;
    if (completedAssignments.length > 0) {
      const totalTime = completedAssignments.reduce((sum, assignment) => {
        const createdTime = assignment.createdAt.getTime();
        const completedTime = assignment.ticket.updatedAt.getTime();
        return sum + (completedTime - createdTime);
      }, 0);

      avgCompletionTime = totalTime / completedAssignments.length / (1000 * 60 * 60); // Convert to hours
    }

    return {
      total,
      completed,
      declined,
      avgCompletionTime: Math.round(avgCompletionTime * 100) / 100
    };
  }

  private async getActiveAssignmentCount(technicianId: string): Promise<number> {
    return this.assignmentRepository.count({
      where: {
        technicianId,
        status: AssignmentStatus.ACCEPTED
      }
    });
  }

  private async cancelPendingAssignments(ticketId: string): Promise<void> {
    await this.assignmentRepository.update(
      {
        ticketId,
        status: AssignmentStatus.PENDING
      },
      {
        status: AssignmentStatus.DECLINED,
        notes: 'Automatically cancelled due to reassignment'
      }
    );
  }

  // Vendor Assignment Methods
  async assignToVendor(
    ticketId: string,
    vendorId: string,
    supervisorId: string,
    expectedCompletionDate?: Date,
    quotedPrice?: number,
    notes?: string
  ): Promise<TicketAssignment> {
    this.logger.log(`Assigning ticket ${ticketId} to vendor ${vendorId}`);

    // Validate ticket exists and belongs to supervisor
    const ticket = await this.ticketRepository.findOne({
      where: { id: ticketId, supervisorId },
      relations: ['supervisor']
    });

    if (!ticket) {
      throw new BadRequestException('Ticket not found or access denied');
    }

    // Validate vendor exists and is approved
    const vendor = await this.userRepository.findOne({
      where: { id: vendorId, role: UserRole.VENDOR }
    });

    // Check vendor approval status via vendor service
    const vendorProfile = await this.vendorService.getVendorProfile(vendorId);
    if (!vendor || !vendorProfile || vendorProfile.approvalStatus !== 'APPROVED') {
      throw new BadRequestException('Vendor not found or not approved');
    }

    // Check if vendor has capacity and increment
    try {
      await this.vendorService.incrementCurrentJobs(vendorId);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw new ConflictException('Vendor has reached maximum assignment capacity');
      }
      throw error;
    }

    // Cancel any existing pending assignments for this ticket
    await this.cancelPendingAssignments(ticketId);

    // Create new vendor assignment
    const newAssignment = this.assignmentRepository.create({
      ticketId,
      vendorId,
      supervisorId,
      status: AssignmentStatus.VENDOR_ASSIGNED,
      assignmentType: 'VENDOR',
      expectedCompletionDate,
      quotedPrice,
      notes: notes || `Assigned to vendor: ${vendorProfile.companyName}`
    });

    const savedAssignment = await this.assignmentRepository.save(newAssignment);

    // Update ticket
    ticket.assigneeId = vendorId;
    ticket.status = TicketStatus.ASSIGNED;
    await this.ticketRepository.save(ticket);

    // Send vendor assignment notification
    await this.vendorNotificationService.notifyVendorAssignment(savedAssignment);

    this.logger.log(`Ticket ${ticketId} assigned to vendor ${vendorId}`);
    return savedAssignment;
  }

  async getVendorAssignments(
    vendorId: string,
    status?: AssignmentStatus,
    page: number = 1,
    limit: number = 10
  ): Promise<{ assignments: TicketAssignment[]; total: number }> {
    this.logger.log(`Fetching assignments for vendor ${vendorId}`);

    const skip = (page - 1) * limit;

    const queryBuilder = this.assignmentRepository.createQueryBuilder('assignment')
      .leftJoinAndSelect('assignment.ticket', 'ticket')
      .leftJoinAndSelect('assignment.supervisor', 'supervisor')
      .where('assignment.vendorId = :vendorId', { vendorId });

    if (status) {
      queryBuilder.andWhere('assignment.status = :status', { status });
    }

    const total = await queryBuilder.getCount();
    queryBuilder
      .orderBy('assignment.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const assignments = await queryBuilder.getMany();

    return { assignments, total };
  }

  async acceptVendorAssignment(assignmentId: string, vendorId: string): Promise<TicketAssignment> {
    this.logger.log(`Vendor ${vendorId} accepting assignment ${assignmentId}`);

    const assignment = await this.validateVendorAssignmentAccess(assignmentId, vendorId);

    if (assignment.status !== AssignmentStatus.VENDOR_ASSIGNED) {
      throw new BadRequestException(`Cannot accept assignment with status ${assignment.status}`);
    }

    // Update assignment status
    assignment.status = AssignmentStatus.VENDOR_IN_PROGRESS;
    const updatedAssignment = await this.assignmentRepository.save(assignment);

    // Update ticket status
    const ticket = assignment.ticket;
    ticket.status = TicketStatus.IN_PROGRESS;
    await this.ticketRepository.save(ticket);

    // Send vendor status update notification
    await this.vendorNotificationService.notifyVendorStatusUpdate(
      updatedAssignment,
      AssignmentStatus.VENDOR_ASSIGNED,
      AssignmentStatus.VENDOR_IN_PROGRESS
    );

    this.logger.log(`Assignment ${assignmentId} accepted by vendor ${vendorId}`);
    return updatedAssignment;
  }

  async completeVendorAssignment(
    assignmentId: string,
    vendorId: string,
    completionNotes?: string
  ): Promise<TicketAssignment> {
    this.logger.log(`Vendor ${vendorId} completing assignment ${assignmentId}`);

    const assignment = await this.validateVendorAssignmentAccess(assignmentId, vendorId);

    if (assignment.status !== AssignmentStatus.VENDOR_IN_PROGRESS) {
      throw new BadRequestException(`Cannot complete assignment with status ${assignment.status}`);
    }

    // Update assignment status and notes
    assignment.status = AssignmentStatus.VENDOR_COMPLETED;
    if (completionNotes) {
      assignment.notes = `${assignment.notes || ''}\n\nCompletion notes: ${completionNotes}`.trim();
    }

    const updatedAssignment = await this.assignmentRepository.save(assignment);

    // Update ticket status
    const ticket = assignment.ticket;
    ticket.status = TicketStatus.COMPLETED;
    await this.ticketRepository.save(ticket);

    // Send vendor completion notification
    await this.vendorNotificationService.notifyVendorCompletion(updatedAssignment, completionNotes);

    // Decrement vendor's current job count
    await this.vendorService.decrementCurrentJobs(vendorId);

    this.logger.log(`Assignment ${assignmentId} completed by vendor ${vendorId}`);
    return updatedAssignment;
  }

  async getAvailableVendors(
    specialization: string,
    serviceArea: string,
    limit: number = 10,
    offset: number = 0
  ): Promise<{ vendors: any[]; total: number }> {
    this.logger.log(`Finding available vendors for specialization: ${specialization}, area: ${serviceArea}`);

    const [vendors, total] = await this.vendorService.getAvailableVendors(
      specialization as any,
      serviceArea,
      limit,
      offset
    );

    return { vendors, total };
  }

  private async validateVendorAssignmentAccess(assignmentId: string, vendorId: string): Promise<TicketAssignment> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id: assignmentId, vendorId },
      relations: ['ticket']
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found or access denied');
    }

    return assignment;
  }
}