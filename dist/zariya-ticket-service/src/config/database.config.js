"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.databaseConfig = void 0;
const typeorm_1 = require("typeorm");
const databaseConfig = async (configService) => {
    return new typeorm_1.DataSource({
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
        synchronize: false,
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
exports.databaseConfig = databaseConfig;
//# sourceMappingURL=database.config.js.map