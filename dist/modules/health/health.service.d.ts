import { Connection } from 'typeorm';
export declare class HealthService {
    private readonly connection;
    constructor(connection: Connection);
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
