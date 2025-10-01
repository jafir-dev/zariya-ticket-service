import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection } from 'typeorm';

@Injectable()
export class HealthService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async checkHealth() {
    const isDatabaseConnected = this.connection.isInitialized;

    return {
      status: isDatabaseConnected ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'zariya-ticket-service',
      version: '1.0.0',
      database: {
        connected: isDatabaseConnected,
        type: 'mysql',
      },
    };
  }
}