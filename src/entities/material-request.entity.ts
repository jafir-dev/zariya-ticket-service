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
import { IsString, IsEnum, IsOptional, IsNumber, IsDecimal, Max, Min } from 'class-validator';
import { Ticket } from './ticket.entity';
import { User } from './user.entity';

export enum MaterialRequestStatus {
  REQUESTED = 'REQUESTED',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  ORDERED = 'ORDERED',
  MATERIALS_READY = 'MATERIALS_READY',
  CANCELLED = 'CANCELLED',
}

@Entity('material_requests')
@Index(['status', 'createdAt']) // Composite index for status+date queries
@Index(['ticketId']) // Index for ticket-specific queries
@Index(['requestedBy']) // Index for user-specific queries
export class MaterialRequest {
  @ApiProperty({ description: 'Material request unique identifier' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Associated ticket ID' })
  @Column({ name: 'ticket_id', type: 'varchar', length: 36 })
  @IsString()
  ticketId: string;

  @ManyToOne(() => Ticket, (ticket) => ticket.materialRequests, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  @ApiProperty({ description: 'User who requested the materials' })
  @Column({ name: 'requested_by', type: 'varchar', length: 36 })
  @IsString()
  requestedBy: string;

  @ManyToOne(() => User, (user) => user.materialRequests, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requested_by' })
  requester: User;

  @ApiProperty({ description: 'Material request title' })
  @Column({ type: 'varchar', length: 255 })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Detailed description of materials needed' })
  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Quantity needed' })
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1 })
  @IsNumber()
  @Max(999999.99)
  @Min(0.01)
  quantity: number;

  @ApiProperty({ description: 'Unit of measurement' })
  @Column({ type: 'varchar', length: 50 })
  @IsString()
  unit: string;

  @ApiProperty({ description: 'Unit price', required: false })
  @Column({ name: 'unit_price', type: 'decimal', precision: 10, scale: 2, nullable: true })
  @IsOptional()
  @IsNumber()
  @Max(999999.99)
  @Min(0)
  unitPrice?: number;

  @ApiProperty({ description: 'Total cost', required: false })
  @Column({ name: 'total_cost', type: 'decimal', precision: 10, scale: 2, nullable: true })
  @IsOptional()
  @IsNumber()
  @Max(99999999.99)
  @Min(0)
  totalCost?: number;

  @ApiProperty({ enum: MaterialRequestStatus, description: 'Current request status' })
  @Column({
    type: 'enum',
    enum: MaterialRequestStatus,
    default: MaterialRequestStatus.REQUESTED,
  })
  @Index(['status']) // Index for status-based filtering
  @IsEnum(MaterialRequestStatus)
  status: MaterialRequestStatus;

  @ApiProperty({ description: 'Additional notes', required: false })
  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ description: 'Creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}