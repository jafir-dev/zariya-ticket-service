import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { Ticket } from './ticket.entity';
import { Quote } from './quote.entity';
import { User } from './user.entity';
import { Receipt } from './receipt.entity';

export enum InvoiceStatus {
  GENERATED = 'GENERATED',
  SENT = 'SENT',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED'
}

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  invoiceNumber: string;

  @Column()
  @Index()
  ticketId: string;

  @Column()
  @Index()
  quoteId: string;

  @Column()
  @Index()
  tenantId: string;

  @Column()
  @Index()
  supervisorId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: InvoiceStatus,
    default: InvoiceStatus.GENERATED
  })
  @Index()
  status: InvoiceStatus;

  @Column({ nullable: true })
  pdfUrl: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  @Index()
  generatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  sentAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  paidAt: Date;

  @Column({ type: 'date', nullable: true })
  dueDate: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => Ticket, ticket => ticket.invoices)
  ticket: Ticket;

  @ManyToOne(() => Quote, quote => quote.invoices)
  quote: Quote;

  @ManyToOne(() => User, user => user.invoicesAsTenant)
  tenant: User;

  @ManyToOne(() => User, user => user.invoicesAsSupervisor)
  supervisor: User;

  @OneToMany(() => Receipt, receipt => receipt.invoice)
  receipts: Receipt[];
}