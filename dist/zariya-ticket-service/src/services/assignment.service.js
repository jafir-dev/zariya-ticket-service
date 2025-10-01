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
var AssignmentService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AssignmentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const assignment_entity_1 = require("../entities/assignment.entity");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const assignment_entity_2 = require("../entities/assignment.entity");
const vendor_service_1 = require("../../../zariya-user-service/src/services/vendor.service");
const vendor_notification_service_1 = require("./vendor-notification.service");
let AssignmentService = AssignmentService_1 = class AssignmentService {
    constructor(assignmentRepository, ticketRepository, userRepository, vendorService, vendorNotificationService) {
        this.assignmentRepository = assignmentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.vendorService = vendorService;
        this.vendorNotificationService = vendorNotificationService;
        this.logger = new common_1.Logger(AssignmentService_1.name);
    }
    async getTechnicianAssignments(technicianId, status, page = 1, limit = 10) {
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
    async acceptAssignment(assignmentId, technicianId) {
        this.logger.log(`Technician ${technicianId} accepting assignment ${assignmentId}`);
        const assignment = await this.validateAssignmentAccess(assignmentId, technicianId);
        if (assignment.status !== assignment_entity_2.AssignmentStatus.PENDING) {
            throw new common_1.BadRequestException(`Cannot accept assignment with status ${assignment.status}`);
        }
        assignment.status = assignment_entity_2.AssignmentStatus.ACCEPTED;
        const updatedAssignment = await this.assignmentRepository.save(assignment);
        const ticket = assignment.ticket;
        ticket.status = ticket_entity_2.TicketStatus.IN_PROGRESS;
        await this.ticketRepository.save(ticket);
        this.logger.log(`Assignment ${assignmentId} accepted by technician ${technicianId}`);
        return updatedAssignment;
    }
    async declineAssignment(assignmentId, technicianId, reason) {
        this.logger.log(`Technician ${technicianId} declining assignment ${assignmentId}`);
        const assignment = await this.validateAssignmentAccess(assignmentId, technicianId);
        if (assignment.status !== assignment_entity_2.AssignmentStatus.PENDING) {
            throw new common_1.BadRequestException(`Cannot decline assignment with status ${assignment.status}`);
        }
        assignment.status = assignment_entity_2.AssignmentStatus.DECLINED;
        if (reason) {
            assignment.notes = `${assignment.notes || ''}\n\nDecline reason: ${reason}`.trim();
        }
        const updatedAssignment = await this.assignmentRepository.save(assignment);
        const ticket = assignment.ticket;
        ticket.status = ticket_entity_2.TicketStatus.NEW;
        ticket.assigneeId = null;
        await this.ticketRepository.save(ticket);
        this.logger.log(`Assignment ${assignmentId} declined by technician ${technicianId}`);
        return updatedAssignment;
    }
    async getAssignmentHistory(technicianId, page = 1, limit = 10) {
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
        const stats = await this.calculateAssignmentStats(technicianId);
        return { assignments, total, stats };
    }
    async reassignTicket(ticketId, newTechnicianId, supervisorId, notes) {
        this.logger.log(`Reassigning ticket ${ticketId} to technician ${newTechnicianId}`);
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId, supervisorId },
            relations: ['supervisor']
        });
        if (!ticket) {
            throw new common_1.BadRequestException('Ticket not found or access denied');
        }
        const newTechnician = await this.userRepository.findOne({
            where: { id: newTechnicianId, role: user_entity_1.UserRole.TECHNICIAN }
        });
        if (!newTechnician) {
            throw new common_1.BadRequestException('New technician not found');
        }
        const currentAssignments = await this.getActiveAssignmentCount(newTechnicianId);
        if (currentAssignments >= 5) {
            throw new common_1.ConflictException('Technician has reached maximum assignment capacity');
        }
        await this.cancelPendingAssignments(ticketId);
        const newAssignment = this.assignmentRepository.create({
            ticketId,
            technicianId: newTechnicianId,
            supervisorId,
            status: assignment_entity_2.AssignmentStatus.PENDING,
            notes: notes || `Reassigned from previous technician`
        });
        const savedAssignment = await this.assignmentRepository.save(newAssignment);
        ticket.assigneeId = newTechnicianId;
        ticket.status = ticket_entity_2.TicketStatus.ASSIGNED;
        await this.ticketRepository.save(ticket);
        this.logger.log(`Ticket ${ticketId} reassigned to technician ${newTechnicianId}`);
        return savedAssignment;
    }
    async cancelAssignment(assignmentId, supervisorId, reason) {
        this.logger.log(`Supervisor ${supervisorId} canceling assignment ${assignmentId}`);
        const assignment = await this.assignmentRepository.findOne({
            where: { id: assignmentId, supervisorId },
            relations: ['ticket']
        });
        if (!assignment) {
            throw new common_1.BadRequestException('Assignment not found or access denied');
        }
        if (assignment.status !== assignment_entity_2.AssignmentStatus.PENDING) {
            throw new common_1.BadRequestException('Can only cancel pending assignments');
        }
        assignment.status = assignment_entity_2.AssignmentStatus.DECLINED;
        if (reason) {
            assignment.notes = `${assignment.notes || ''}\n\nCancelled by supervisor: ${reason}`.trim();
        }
        await this.assignmentRepository.save(assignment);
        const ticket = assignment.ticket;
        ticket.status = ticket_entity_2.TicketStatus.NEW;
        ticket.assigneeId = null;
        await this.ticketRepository.save(ticket);
        this.logger.log(`Assignment ${assignmentId} cancelled by supervisor ${supervisorId}`);
    }
    async validateAssignmentAccess(assignmentId, technicianId) {
        const assignment = await this.assignmentRepository.findOne({
            where: { id: assignmentId, technicianId },
            relations: ['ticket']
        });
        if (!assignment) {
            throw new common_1.NotFoundException('Assignment not found or access denied');
        }
        return assignment;
    }
    async calculateAssignmentStats(technicianId) {
        const assignments = await this.assignmentRepository.find({
            where: { technicianId },
            relations: ['ticket']
        });
        const total = assignments.length;
        const completed = assignments.filter(a => a.ticket.status === ticket_entity_2.TicketStatus.COMPLETED && a.status === assignment_entity_2.AssignmentStatus.ACCEPTED).length;
        const declined = assignments.filter(a => a.status === assignment_entity_2.AssignmentStatus.DECLINED).length;
        const completedAssignments = assignments.filter(a => a.ticket.status === ticket_entity_2.TicketStatus.COMPLETED && a.status === assignment_entity_2.AssignmentStatus.ACCEPTED);
        let avgCompletionTime = 0;
        if (completedAssignments.length > 0) {
            const totalTime = completedAssignments.reduce((sum, assignment) => {
                const createdTime = assignment.createdAt.getTime();
                const completedTime = assignment.ticket.updatedAt.getTime();
                return sum + (completedTime - createdTime);
            }, 0);
            avgCompletionTime = totalTime / completedAssignments.length / (1000 * 60 * 60);
        }
        return {
            total,
            completed,
            declined,
            avgCompletionTime: Math.round(avgCompletionTime * 100) / 100
        };
    }
    async getActiveAssignmentCount(technicianId) {
        return this.assignmentRepository.count({
            where: {
                technicianId,
                status: assignment_entity_2.AssignmentStatus.ACCEPTED
            }
        });
    }
    async cancelPendingAssignments(ticketId) {
        await this.assignmentRepository.update({
            ticketId,
            status: assignment_entity_2.AssignmentStatus.PENDING
        }, {
            status: assignment_entity_2.AssignmentStatus.DECLINED,
            notes: 'Automatically cancelled due to reassignment'
        });
    }
    async assignToVendor(ticketId, vendorId, supervisorId, expectedCompletionDate, quotedPrice, notes) {
        this.logger.log(`Assigning ticket ${ticketId} to vendor ${vendorId}`);
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId, supervisorId },
            relations: ['supervisor']
        });
        if (!ticket) {
            throw new common_1.BadRequestException('Ticket not found or access denied');
        }
        const vendor = await this.userRepository.findOne({
            where: { id: vendorId, role: user_entity_1.UserRole.VENDOR }
        });
        const vendorProfile = await this.vendorService.getVendorProfile(vendorId);
        if (!vendor || !vendorProfile || vendorProfile.approvalStatus !== 'APPROVED') {
            throw new common_1.BadRequestException('Vendor not found or not approved');
        }
        try {
            await this.vendorService.incrementCurrentJobs(vendorId);
        }
        catch (error) {
            if (error instanceof common_1.BadRequestException) {
                throw new common_1.ConflictException('Vendor has reached maximum assignment capacity');
            }
            throw error;
        }
        await this.cancelPendingAssignments(ticketId);
        const newAssignment = this.assignmentRepository.create({
            ticketId,
            vendorId,
            supervisorId,
            status: assignment_entity_2.AssignmentStatus.VENDOR_ASSIGNED,
            assignmentType: 'VENDOR',
            expectedCompletionDate,
            quotedPrice,
            notes: notes || `Assigned to vendor: ${vendorProfile.companyName}`
        });
        const savedAssignment = await this.assignmentRepository.save(newAssignment);
        ticket.assigneeId = vendorId;
        ticket.status = ticket_entity_2.TicketStatus.ASSIGNED;
        await this.ticketRepository.save(ticket);
        await this.vendorNotificationService.notifyVendorAssignment(savedAssignment);
        this.logger.log(`Ticket ${ticketId} assigned to vendor ${vendorId}`);
        return savedAssignment;
    }
    async getVendorAssignments(vendorId, status, page = 1, limit = 10) {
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
    async acceptVendorAssignment(assignmentId, vendorId) {
        this.logger.log(`Vendor ${vendorId} accepting assignment ${assignmentId}`);
        const assignment = await this.validateVendorAssignmentAccess(assignmentId, vendorId);
        if (assignment.status !== assignment_entity_2.AssignmentStatus.VENDOR_ASSIGNED) {
            throw new common_1.BadRequestException(`Cannot accept assignment with status ${assignment.status}`);
        }
        assignment.status = assignment_entity_2.AssignmentStatus.VENDOR_IN_PROGRESS;
        const updatedAssignment = await this.assignmentRepository.save(assignment);
        const ticket = assignment.ticket;
        ticket.status = ticket_entity_2.TicketStatus.IN_PROGRESS;
        await this.ticketRepository.save(ticket);
        await this.vendorNotificationService.notifyVendorStatusUpdate(updatedAssignment, assignment_entity_2.AssignmentStatus.VENDOR_ASSIGNED, assignment_entity_2.AssignmentStatus.VENDOR_IN_PROGRESS);
        this.logger.log(`Assignment ${assignmentId} accepted by vendor ${vendorId}`);
        return updatedAssignment;
    }
    async completeVendorAssignment(assignmentId, vendorId, completionNotes) {
        this.logger.log(`Vendor ${vendorId} completing assignment ${assignmentId}`);
        const assignment = await this.validateVendorAssignmentAccess(assignmentId, vendorId);
        if (assignment.status !== assignment_entity_2.AssignmentStatus.VENDOR_IN_PROGRESS) {
            throw new common_1.BadRequestException(`Cannot complete assignment with status ${assignment.status}`);
        }
        assignment.status = assignment_entity_2.AssignmentStatus.VENDOR_COMPLETED;
        if (completionNotes) {
            assignment.notes = `${assignment.notes || ''}\n\nCompletion notes: ${completionNotes}`.trim();
        }
        const updatedAssignment = await this.assignmentRepository.save(assignment);
        const ticket = assignment.ticket;
        ticket.status = ticket_entity_2.TicketStatus.COMPLETED;
        await this.ticketRepository.save(ticket);
        await this.vendorNotificationService.notifyVendorCompletion(updatedAssignment, completionNotes);
        await this.vendorService.decrementCurrentJobs(vendorId);
        this.logger.log(`Assignment ${assignmentId} completed by vendor ${vendorId}`);
        return updatedAssignment;
    }
    async getAvailableVendors(specialization, serviceArea, limit = 10, offset = 0) {
        this.logger.log(`Finding available vendors for specialization: ${specialization}, area: ${serviceArea}`);
        const [vendors, total] = await this.vendorService.getAvailableVendors(specialization, serviceArea, limit, offset);
        return { vendors, total };
    }
    async validateVendorAssignmentAccess(assignmentId, vendorId) {
        const assignment = await this.assignmentRepository.findOne({
            where: { id: assignmentId, vendorId },
            relations: ['ticket']
        });
        if (!assignment) {
            throw new common_1.NotFoundException('Assignment not found or access denied');
        }
        return assignment;
    }
};
exports.AssignmentService = AssignmentService;
exports.AssignmentService = AssignmentService = AssignmentService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(assignment_entity_1.TicketAssignment)),
    __param(1, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(2, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        vendor_service_1.VendorService,
        vendor_notification_service_1.VendorNotificationService])
], AssignmentService);
//# sourceMappingURL=assignment.service.js.map