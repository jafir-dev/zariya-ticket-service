import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';

export const databaseConfig = async (configService: ConfigService): Promise<DataSource> => {
  return new DataSource({
    type: 'mysql',
    host: configService.get('DB_HOST', 'localhost'),
    port: parseInt(configService.get('DB_PORT', '3306')),
    username: configService.get('DB_USER', 'root'),
    password: configService.get('DB_PASSWORD', ''),
    database: configService.get('DB_NAME', 'zariya_tickets'),
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../migrations/*{.ts,.js}'],
    migrationsTableName: 'migrations',
    logging: configService.get('NODE_ENV') === 'development',
    synchronize: false, // Use migrations in production

    // Connection pooling configuration
    poolSize: parseInt(configService.get('DB_POOL_SIZE', '20')),
    maxQueryExecutionTime: parseInt(configService.get('DB_MAX_QUERY_TIME', '30000')),
    extra: {
      connectionLimit: parseInt(configService.get('DB_CONNECTION_LIMIT', '20')),
      acquireTimeout: parseInt(configService.get('DB_ACQUIRE_TIMEOUT', '60000')),
      timeout: parseInt(configService.get('DB_TIMEOUT', '60000')),
      reconnect: true,
      multipleStatements: false,
    },
  });
};