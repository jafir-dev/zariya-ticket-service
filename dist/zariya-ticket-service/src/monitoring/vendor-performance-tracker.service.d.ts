import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
export interface VendorPerformanceMetrics {
    vendorId: string;
    vendorName: string;
    totalAssignments: number;
    completedAssignments: number;
    failedAssignments: number;
    averageCompletionTime: number;
    acceptanceRate: number;
    completionRate: number;
    currentWorkload: number;
    maxCapacity: number;
    utilizationRate: number;
    rating?: number;
    lastActivity?: Date;
    performanceTrend: 'IMPROVING' | 'STABLE' | 'DECLINING';
    specialties: string[];
    serviceAreas: string[];
}
export interface PerformanceAlert {
    vendorId: string;
    type: 'LOW_COMPLETION_RATE' | 'HIGH_FAILURE_RATE' | 'SLOW_RESPONSE' | 'OVER_CAPACITY';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    message: string;
    threshold: number;
    currentValue: number;
    timestamp: Date;
}
export declare class VendorPerformanceTrackerService implements OnModuleInit {
    private readonly assignmentRepository;
    private readonly vendorProfileRepository;
    private readonly logger;
    private performanceCache;
    private alerts;
    constructor(assignmentRepository: Repository<TicketAssignment>, vendorProfileRepository: Repository<VendorProfile>);
    onModuleInit(): Promise<void>;
    private initializePerformanceTracking;
    updateAllVendorPerformance(): Promise<void>;
    calculateVendorPerformance(vendorId: string): Promise<VendorPerformanceMetrics>;
    private calculatePerformanceTrend;
    private calculateCompletionRate;
    private checkPerformanceThresholds;
    getVendorPerformance(vendorId: string): VendorPerformanceMetrics | null;
    getAllVendorPerformance(): VendorPerformanceMetrics[];
    getTopPerformingVendors(limit?: number): VendorPerformanceMetrics[];
    getVendorsNeedingAttention(): VendorPerformanceMetrics[];
    getPerformanceAlerts(vendorId?: string): PerformanceAlert[];
    generatePerformanceReport(): Promise<any>;
    private analyzePerformanceBySpecialty;
    cleanupOldAlerts(): Promise<void>;
}
