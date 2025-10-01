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
import { IsString, IsEnum, IsNumber, IsOptional, IsDate, IsArray } from 'class-validator';
import { Ticket } from './ticket.entity';
import { Invoice } from './invoice.entity';

export enum QuoteStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  DECLINED = 'DECLINED',
  EXPIRED = 'EXPIRED',
}

@Entity('quotes')
@Index(['ticketId']) // Index for ticket-specific quote queries
@Index(['status', 'createdAt']) // Composite index for status-based filtering
export class Quote {
  @ApiProperty({ description: 'Quote unique identifier' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Associated ticket ID' })
  @Column({ name: 'ticket_id', type: 'varchar', length: 36 })
  @Index(['ticketId']) // Index for ticket-specific quote queries
  @IsString()
  ticketId: string;

  @ManyToOne(() => Ticket, (ticket) => ticket.quotes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  @OneToMany(() => Invoice, (invoice) => invoice.quote, { cascade: true })
  @IsArray()
  invoices: Invoice[];

  @ApiProperty({ description: 'Labor cost' })
  @Column({ name: 'labor_cost', type: 'decimal', precision: 10, scale: 2 })
  @IsNumber({ maxDecimalPlaces: 2 })
  laborCost: number;

  @ApiProperty({ description: 'Material cost' })
  @Column({ name: 'material_cost', type: 'decimal', precision: 10, scale: 2 })
  @IsNumber({ maxDecimalPlaces: 2 })
  materialCost: number;

  @ApiProperty({ description: 'Total cost (labor + material)' })
  @Column({ name: 'total_cost', type: 'decimal', precision: 10, scale: 2 })
  @IsNumber({ maxDecimalPlaces: 2 })
  totalCost: number;

  @ApiProperty({ description: 'Quote description' })
  @Column({ type: 'text' })
  @IsString()
  description: string;

  @ApiProperty({ enum: QuoteStatus, description: 'Quote status' })
  @Column({
    type: 'enum',
    enum: QuoteStatus,
    default: QuoteStatus.PENDING,
  })
  @Index(['status']) // Index for status-based filtering
  @IsEnum(QuoteStatus)
  status: QuoteStatus;

  @ApiProperty({ description: 'Creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  @Index(['createdAt']) // Index for sorting and date-based queries
  createdAt: Date;

  @ApiProperty({ description: 'Approval timestamp', required: false })
  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  @IsOptional()
  @IsDate()
  approvedAt?: Date;

  @ApiProperty({ description: 'ID of user who approved/declined the quote', required: false })
  @Column({ name: 'approved_by', type: 'varchar', length: 36, nullable: true })
  @IsOptional()
  @IsString()
  approvedBy?: string;

  @ApiProperty({ description: 'Quote expiration date for approval', required: false })
  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  @IsOptional()
  @IsDate()
  expiresAt?: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  @Index(['updatedAt']) // Index for sorting and update-based queries
  updatedAt: Date;
}