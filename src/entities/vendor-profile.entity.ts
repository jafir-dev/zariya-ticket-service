import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { VendorRating } from './vendor-rating.entity';

export enum VendorStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED'
}

export enum VerificationStatus {
  NOT_VERIFIED = 'NOT_VERIFIED',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED'
}

@Entity('vendor_profiles')
export class VendorProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'business_name' })
  businessName: string;

  @Column({ name: 'business_type' })
  businessType: string;

  @Column({ name: 'contact_email' })
  contactEmail: string;

  @Column({ name: 'contact_phone' })
  contactPhone: string;

  @Column({ name: 'business_address', type: 'text' })
  businessAddress: string;

  @Column({ name: 'service_area', type: 'simple-array' })
  serviceArea: string[];

  @Column({ name: 'specializations', type: 'simple-array' })
  specializations: string[];

  @Column({
    type: 'enum',
    enum: VendorStatus,
    default: VendorStatus.PENDING,
  })
  status: VendorStatus;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.NOT_VERIFIED,
  })
  @Index()
  verificationStatus: VerificationStatus;

  @Column({
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0.00,
  })
  averageRating: number;

  @Column({ name: 'total_ratings', default: 0 })
  totalRatings: number;

  @Column({ name: 'completed_assignments', default: 0 })
  completedAssignments: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'is_verified', default: false })
  isVerified: boolean;

  @Column({ name: 'verification_notes', type: 'text', nullable: true })
  verificationNotes?: string;

  @Column({ name: 'verified_by', nullable: true })
  verifiedBy?: string;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  @Column({ type: 'json', nullable: true })
  businessHours: {
    [key: string]: {
      open: string;
      close: string;
      closed: boolean;
    };
  };

  @Column({ type: 'json', nullable: true })
  services: Array<{
    name: string;
    description: string;
    basePrice: number;
    category: string;
  }>;

  @Column({ name: 'license_number', nullable: true })
  licenseNumber?: string;

  @Column({ name: 'insurance_info', type: 'json', nullable: true })
  insuranceInfo?: {
    provider: string;
    policyNumber: string;
    expiryDate: Date;
    coverageAmount: number;
  };

  @Column({ name: 'bank_account_info', type: 'json', nullable: true })
  bankAccountInfo?: {
    accountNumber: string;
    routingNumber: string;
    accountHolderName: string;
    bankName: string;
  };

  @Column({ type: 'json', nullable: true })
  metadata: {
    website?: string;
    socialMedia?: Record<string, string>;
    yearsInBusiness?: number;
    employeeCount?: number;
    certifications?: string[];
    languages?: string[];
  };

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @OneToMany(() => VendorRating, rating => rating.vendor)
  ratings: VendorRating[];
}