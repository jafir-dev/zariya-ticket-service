import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, OneToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Ticket } from './ticket.entity';
import { TicketAssignment } from './assignment.entity';
import { MaterialRequest } from './material-request.entity';
import { Invoice } from './invoice.entity';

export enum UserRole {
  TENANT = 'TENANT',
  BUILDING_OWNER = 'BUILDING_OWNER',
  FMC_HEAD = 'FMC_HEAD',
  SUPERVISOR = 'SUPERVISOR',
  TECHNICIAN = 'TECHNICIAN',
  PROCUREMENT = 'PROCUREMENT',
  VENDOR = 'VENDOR',
  ADMIN = 'ADMIN',
}

@Entity('users')
export class User {
  @ApiProperty({ description: 'User unique identifier' })
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @ApiProperty({ description: 'User email address' })
  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @ApiProperty({ description: 'User first name' })
  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @ApiProperty({ description: 'User last name' })
  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @ApiProperty({ enum: UserRole, description: 'User role' })
  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.TENANT,
  })
  role: UserRole;

  @ApiProperty({ description: 'Account creation timestamp' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Add fullName getter for compatibility
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  @OneToMany(() => Ticket, (ticket) => ticket.creator)
  createdTickets: Ticket[];

  @OneToMany(() => Ticket, (ticket) => ticket.assignee)
  assignedTickets: Ticket[];

  @OneToMany(() => Ticket, (ticket) => ticket.supervisor)
  supervisedTickets: Ticket[];

  @OneToMany(() => TicketAssignment, (assignment) => assignment.supervisor)
  supervisorAssignments: TicketAssignment[];

  @OneToMany(() => TicketAssignment, (assignment) => assignment.technician)
  technicianAssignments: TicketAssignment[];

  @OneToMany(() => TicketAssignment, (assignment) => assignment.vendor)
  vendorAssignments: TicketAssignment[];

  @OneToMany(() => MaterialRequest, (request) => request.requester)
  materialRequests: MaterialRequest[];

  @OneToMany(() => Invoice, (invoice) => invoice.tenant)
  invoicesAsTenant: Invoice[];

  @OneToMany(() => Invoice, (invoice) => invoice.supervisor)
  invoicesAsSupervisor: Invoice[];

  // Vendor profile relationship (simplified for cross-service reference)
  @OneToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'vendor_profile_id' })
  vendorProfile?: User;
}