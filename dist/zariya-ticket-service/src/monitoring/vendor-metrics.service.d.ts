import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { TicketAssignment } from '../entities/assignment.entity';
import { VendorProfile } from '../entities/vendor-profile.entity';
export declare class VendorMetricsService implements OnModuleInit {
    private readonly assignmentRepository;
    private readonly vendorProfileRepository;
    private readonly logger;
    private metrics;
    constructor(assignmentRepository: Repository<TicketAssignment>, vendorProfileRepository: Repository<VendorProfile>);
    onModuleInit(): Promise<void>;
    private initializeMetrics;
    updateAllMetrics(): Promise<void>;
    private updateVendorMetrics;
    private updateAssignmentMetrics;
    private updatePerformanceMetrics;
    getMetrics(): {
        system: {
            uptime: number;
            memoryUsage: NodeJS.MemoryUsage;
            lastUpdate: Date;
            healthy: boolean;
        };
        vendorRegistrations: {
            total: number;
            pending: number;
            approved: number;
            rejected: number;
        };
        assignments: {
            total: number;
            assigned: number;
            inProgress: number;
            completed: number;
            failed: number;
        };
        performance: {
            avgCompletionTime: number;
            acceptanceRate: number;
            completionRate: number;
        };
    };
    getVendorPerformanceSummary(vendorId: string): Promise<any>;
    getSystemHealth(): Promise<{
        status: string;
        database: string;
        metrics: {
            lastUpdate: Date;
            isFresh: boolean;
            age: number;
        };
        uptime: number;
        error?: undefined;
    } | {
        status: string;
        database: string;
        error: any;
        uptime: number;
        metrics?: undefined;
    }>;
    private triggerMonitoringAlert;
    checkForAnomalies(): Promise<void>;
    private checkVendorRegistrationAnomalies;
    private checkAssignmentAnomalies;
    private checkPerformanceAnomalies;
}
