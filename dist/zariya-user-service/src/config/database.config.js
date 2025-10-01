"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.databaseProviders = void 0;
const typeorm_1 = require("typeorm");
const config_1 = require("@nestjs/config");
exports.databaseProviders = [
    {
        provide: 'DATA_SOURCE',
        useFactory: async (configService) => {
            const dataSource = new typeorm_1.DataSource({
                type: 'mysql',
                host: configService.get('DB_HOST', 'localhost'),
                port: configService.get('DB_PORT', 3306),
                username: configService.get('DB_USERNAME', 'root'),
                password: configService.get('DB_PASSWORD', ''),
                database: configService.get('DB_NAME', 'zariya_user_service'),
                entities: [__dirname + '/../entities/*.entity{.ts,.js}'],
                migrations: [__dirname + '/../migrations/*{.ts,.js}'],
                synchronize: configService.get('DB_SYNC', false),
                logging: configService.get('DB_LOGGING', false),
            });
            await dataSource.initialize();
            return dataSource;
        },
        inject: [config_1.ConfigService],
    },
];
//# sourceMappingURL=database.config.js.map