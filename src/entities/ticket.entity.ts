import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsOptional, IsArray } from 'class-validator';
import { MediaFile } from './media-file.entity';
import { User } from './user.entity';
import { TicketAssignment } from './assignment.entity';
import { Quote } from './quote.entity';
import { MaterialRequest } from './material-request.entity';
import { Invoice } from './invoice.entity';

export enum TicketStatus {
  NEW = 'NEW',
  ASSIGNED = 'ASSIGNED',
  IN_PROGRESS = 'IN_PROGRESS',
  PENDING_QUOTE_APPROVAL = 'PENDING_QUOTE_APPROVAL',
  QUOTE_APPROVED = 'QUOTE_APPROVED',
  QUOTE_DECLINED = 'QUOTE_DECLINED',
  QUOTE_EXPIRED = 'QUOTE_EXPIRED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum TicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

@Entity('tickets')
@Index(['status', 'createdAt']) // Composite index for common status+date queries
@Index(['creatorId', 'createdAt']) // Composite index for user ticket lists
@Index(['propertyId', 'status']) // Composite index for property status reports
export class Ticket {
  @ApiProperty({ description: 'Ticket unique identifier' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Ticket title' })
  @Column({ type: 'varchar', length: 255 })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Detailed description of the issue' })
  @Column({ type: 'text' })
  @IsString()
  description: string;

  @ApiProperty({ enum: TicketStatus, description: 'Current ticket status' })
  @Column({
    type: 'enum',
    enum: TicketStatus,
    default: TicketStatus.NEW,
  })
  @Index(['status']) // Index for status-based filtering
  @IsEnum(TicketStatus)
  status: TicketStatus;

  @ApiProperty({ enum: TicketPriority, description: 'Ticket priority level' })
  @Column({
    type: 'enum',
    enum: TicketPriority,
    default: TicketPriority.MEDIUM,
  })
  @IsEnum(TicketPriority)
  priority: TicketPriority;

  @ApiProperty({ description: 'Ticket category', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ description: 'ID of user who created the ticket' })
  @Column({ name: 'creator_id', type: 'varchar', length: 36 })
  @Index(['creatorId']) // Index for user-specific ticket queries
  @IsString()
  creatorId: string;

  @ManyToOne(() => User, (user) => user.createdTickets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'creator_id' })
  creator: User;

  @ApiProperty({ description: 'ID of assigned technician', required: false })
  @Column({ name: 'assignee_id', type: 'varchar', length: 36, nullable: true })
  @IsOptional()
  @IsString()
  assigneeId?: string;

  @ManyToOne(() => User, (user) => user.assignedTickets, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assignee_id' })
  assignee?: User;

  @ApiProperty({ description: 'ID of responsible supervisor' })
  @Column({ name: 'supervisor_id', type: 'varchar', length: 36 })
  @IsString()
  supervisorId: string;

  @ManyToOne(() => User, (user) => user.supervisedTickets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'supervisor_id' })
  supervisor: User;

  @ApiProperty({ description: 'Property ID' })
  @Column({ name: 'property_id', type: 'varchar', length: 36 })
  @Index(['propertyId']) // Index for property-specific queries
  @IsString()
  propertyId: string;

  @ApiProperty({ description: 'Property name' })
  @Column({ name: 'property_name', type: 'varchar', length: 255 })
  @IsString()
  propertyName: string;

  @ApiProperty({ description: 'Unit number', required: false })
  @Column({ name: 'unit_number', type: 'varchar', length: 50, nullable: true })
  @IsOptional()
  @IsString()
  unitNumber?: string;

  @ApiProperty({ description: 'Floor', required: false })
  @Column({ name: 'floor', type: 'varchar', length: 50, nullable: true })
  @IsOptional()
  @IsString()
  floor?: string;

  @ApiProperty({ description: 'Area within property', required: false })
  @Column({ name: 'area', type: 'varchar', length: 100, nullable: true })
  @IsOptional()
  @IsString()
  area?: string;

  @ApiProperty({ description: 'OTP for completion verification', required: false })
  @Column({ name: 'completion_otp', type: 'varchar', length: 10, nullable: true })
  @IsOptional()
  @IsString()
  completionOtp?: string;

  @OneToMany(() => MediaFile, (mediaFile) => mediaFile.ticket, { cascade: true })
  @IsArray()
  mediaFiles: MediaFile[];

  @OneToMany(() => TicketAssignment, (assignment) => assignment.ticket, { cascade: true })
  @IsArray()
  assignments: TicketAssignment[];

  @OneToMany(() => Quote, (quote) => quote.ticket, { cascade: true })
  @IsArray()
  quotes: Quote[];

  @OneToMany(() => MaterialRequest, (request) => request.ticket, { cascade: true })
  @IsArray()
  materialRequests: MaterialRequest[];

  @OneToMany(() => Invoice, (invoice) => invoice.ticket, { cascade: true })
  @IsArray()
  invoices: Invoice[];

  @ApiProperty({ description: 'Creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  @Index(['createdAt']) // Index for sorting and date-based queries
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  @Index(['updatedAt']) // Index for sorting and update-based queries
  updatedAt: Date;
}