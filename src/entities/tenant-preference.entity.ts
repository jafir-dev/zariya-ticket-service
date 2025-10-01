import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany } from 'typeorm';
import { User } from './user.entity';

export enum NotificationType {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  IN_APP = 'in_app'
}

export enum NotificationCategory {
  INVOICE_GENERATED = 'invoice_generated',
  INVOICE_OVERDUE = 'invoice_overdue',
  PAYMENT_RECEIVED = 'payment_received',
  TICKET_UPDATED = 'ticket_updated',
  MAINTENANCE_SCHEDULED = 'maintenance_scheduled',
  VENDOR_ASSIGNMENT = 'vendor_assignment',
  VENDOR_STATUS_UPDATE = 'vendor_status_update',
  VENDOR_COMPLETION = 'vendor_completion',
  VENDOR_QUOTE_REQUEST = 'vendor_quote_request'
}

@Entity('tenant_preferences')
export class TenantPreference {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  tenant: User;

  @Column({
    type: 'enum',
    enum: NotificationCategory,
    name: 'notification_category'
  })
  notificationCategory: NotificationCategory;

  @Column({
    type: 'simple-array',
    name: 'enabled_channels',
    default: ['email']
  })
  enabledChannels: NotificationType[];

  @Column({
    name: 'is_enabled',
    default: true
  })
  isEnabled: boolean;

  @Column({
    name: 'email_frequency',
    type: 'varchar',
    default: 'immediate'
  })
  emailFrequency: 'immediate' | 'daily' | 'weekly';

  @Column({
    name: 'language_preference',
    default: 'en'
  })
  languagePreference: string;

  @Column({
    name: 'timezone',
    default: 'UTC'
  })
  timezone: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'updated_by' })
  updatedBy: string;
}