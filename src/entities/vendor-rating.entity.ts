import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, Index } from 'typeorm';
import { TicketAssignment } from './assignment.entity';
import { User } from './user.entity';
import { VendorProfile } from './vendor-profile.entity';

export enum RatingSource {
  TENANT = 'TENANT',
  SUPERVISOR = 'SUPERVISOR',
  SYSTEM = 'SYSTEM'
}

export enum RatingCategory {
  QUALITY = 'QUALITY',
  TIMELINESS = 'TIMELINESS',
  PROFESSIONALISM = 'PROFESSIONALISM',
  COMMUNICATION = 'COMMUNICATION',
  VALUE = 'VALUE'
}

export enum RatingStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  FLAGGED = 'FLAGGED'
}

@Entity('vendor_ratings')
export class VendorRating {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'vendor_id' })
  @Index()
  vendorId: string;

  @Column({ name: 'assignment_id' })
  @Index()
  assignmentId: string;

  @Column({ name: 'rater_id' })
  @Index()
  raterId: string;

  @Column({
    type: 'enum',
    enum: RatingSource,
  })
  @Index()
  source: RatingSource;

  @Column({
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0.00,
  })
  overallRating: number;

  @Column({
    type: 'json',
    nullable: true,
  })
  categoryRatings: {
    [key in RatingCategory]?: number;
  };

  @Column({ type: 'text', nullable: true })
  review: string;

  @Column({
    type: 'enum',
    enum: RatingStatus,
    default: RatingStatus.PENDING,
  })
  @Index()
  status: RatingStatus;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ type: 'json', nullable: true })
  metadata: {
    responseTime?: number; // in hours
    completionTime?: number; // in hours
    complexity?: 'SIMPLE' | 'MODERATE' | 'COMPLEX';
    weatherConditions?: string;
    emergency?: boolean;
    additionalServices?: string[];
    issuesEncountered?: string[];
  };

  @Column({ name: 'is_verified', default: false })
  @Index()
  isVerified: boolean;

  @Column({ name: 'verified_by', nullable: true })
  verifiedBy?: string;

  @Column({ name: 'verified_at', type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  @Column({ name: 'is_anonymous', default: false })
  isAnonymous: boolean;

  @Column({ name: 'helpful_count', default: 0 })
  helpfulCount: number;

  @Column({ name: 'report_count', default: 0 })
  reportCount: number;

  @Column({ name: 'response_from_vendor', type: 'text', nullable: true })
  responseFromVendor?: string;

  @Column({ name: 'response_date', type: 'timestamp', nullable: true })
  responseDate?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => VendorProfile, vendor => vendor.ratings)
  vendor: VendorProfile;

  @ManyToOne(() => TicketAssignment, assignment => assignment.id)
  assignment: TicketAssignment;

  @ManyToOne(() => User, user => user.id)
  rater: User;

  @OneToMany(() => VendorRatingFlag, flag => flag.rating)
  flags: VendorRatingFlag[];
}

@Entity('vendor_rating_flags')
export class VendorRatingFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'rating_id' })
  @Index()
  ratingId: string;

  @Column({ name: 'flagged_by' })
  @Index()
  flaggedBy: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({
    type: 'enum',
    enum: ['INAPPROPRIATE', 'SPAM', 'FAKE', 'HARASSMENT', 'OTHER'],
    default: 'OTHER',
  })
  flagType: string;

  @Column({ name: 'is_resolved', default: false })
  isResolved: boolean;

  @Column({ name: 'resolved_by', nullable: true })
  resolvedBy?: string;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt?: Date;

  @Column({ name: 'resolution_notes', type: 'text', nullable: true })
  resolutionNotes?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => VendorRating, rating => rating.flags)
  rating: VendorRating;
}