import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
export declare const databaseConfig: (configService: ConfigService) => Promise<DataSource>;
