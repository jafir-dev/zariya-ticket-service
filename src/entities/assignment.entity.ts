import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsUUID, IsDate } from 'class-validator';
import { Ticket } from './ticket.entity';
import { User } from './user.entity';

export enum AssignmentStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  VENDOR_ASSIGNED = 'VENDOR_ASSIGNED',
  VENDOR_IN_PROGRESS = 'VENDOR_IN_PROGRESS',
  VENDOR_COMPLETED = 'VENDOR_COMPLETED',
}

@Entity('ticket_assignments')
@Index(['ticketId', 'status']) // Composite index for ticket status queries
@Index(['technicianId', 'status']) // Composite index for technician workload
@Index(['vendorId', 'status']) // Composite index for vendor workload
@Index(['supervisorId', 'createdAt']) // Composite index for supervisor activity
export class TicketAssignment {
  @ApiProperty({ description: 'Assignment unique identifier' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Associated ticket ID' })
  @Column({ name: 'ticket_id', type: 'varchar', length: 36 })
  @IsUUID()
  @Index(['ticketId']) // Index for ticket-specific queries
  ticketId: string;

  @ManyToOne(() => Ticket, (ticket) => ticket.assignments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  @ApiProperty({ description: 'Supervisor who made the assignment' })
  @Column({ name: 'supervisor_id', type: 'varchar', length: 36 })
  @IsUUID()
  @Index(['supervisorId']) // Index for supervisor-specific queries
  supervisorId: string;

  @ManyToOne(() => User, (user) => user.supervisorAssignments)
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: User;

  @ApiProperty({ description: 'Assigned technician (optional if vendor assigned)' })
  @Column({ name: 'technician_id', type: 'varchar', length: 36, nullable: true })
  @IsUUID()
  @IsOptional()
  @Index(['technicianId']) // Index for technician-specific queries
  technicianId?: string;

  @ManyToOne(() => User, (user) => user.technicianAssignments)
  @JoinColumn({ name: 'technician_id' })
  technician?: User;

  @ApiProperty({ description: 'Assigned vendor (optional if technician assigned)' })
  @Column({ name: 'vendor_id', type: 'varchar', length: 36, nullable: true })
  @IsUUID()
  @IsOptional()
  @Index(['vendorId']) // Index for vendor-specific queries
  vendorId?: string;

  @ManyToOne(() => User, (user) => user.vendorAssignments)
  @JoinColumn({ name: 'vendor_id' })
  vendor?: User;

  @ApiProperty({ enum: AssignmentStatus, description: 'Assignment status' })
  @Column({
    type: 'enum',
    enum: AssignmentStatus,
    default: AssignmentStatus.PENDING,
  })
  @Index(['status']) // Index for status-based filtering
  @IsEnum(AssignmentStatus)
  status: AssignmentStatus;

  @ApiProperty({ description: 'Assignment notes', required: false })
  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Expected completion date for vendor assignments', required: false })
  @Column({ name: 'expected_completion_date', type: 'timestamp', nullable: true })
  @IsOptional()
  @IsDate()
  expectedCompletionDate?: Date;

  @ApiProperty({ description: 'Vendor quoted price', required: false })
  @Column({ name: 'quoted_price', type: 'decimal', precision: 10, scale: 2, nullable: true })
  @IsOptional()
  quotedPrice?: number;

  @ApiProperty({ description: 'Assignment type', enum: ['TECHNICIAN', 'VENDOR'] })
  @Column({
    name: 'assignment_type',
    type: 'enum',
    enum: ['TECHNICIAN', 'VENDOR'],
    default: 'TECHNICIAN',
  })
  @IsEnum(['TECHNICIAN', 'VENDOR'])
  assignmentType: 'TECHNICIAN' | 'VENDOR';

  @ApiProperty({ description: 'Assignment creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  @Index(['createdAt']) // Index for sorting and date-based queries
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  @Index(['updatedAt']) // Index for sorting and update-based queries
  updatedAt: Date;
}