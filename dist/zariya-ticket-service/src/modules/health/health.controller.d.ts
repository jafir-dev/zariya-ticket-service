import { HealthService } from './health.service';
export declare class HealthController {
    private readonly healthService;
    constructor(healthService: HealthService);
    checkHealth(): Promise<{
        status: string;
        timestamp: string;
        service: string;
        version: string;
        database: {
            connected: boolean;
            type: string;
        };
    }>;
}
