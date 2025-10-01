"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const passport_1 = require("@nestjs/passport");
const jwt_1 = require("@nestjs/jwt");
const user_entity_1 = require("./entities/user.entity");
const vendor_profile_entity_1 = require("./entities/vendor-profile.entity");
const user_controller_1 = require("./controllers/user.controller");
const vendor_controller_1 = require("./controllers/vendor.controller");
const user_service_1 = require("./services/user.service");
const vendor_service_1 = require("./services/vendor.service");
const jwt_strategy_1 = require("./strategies/jwt.strategy");
const refresh_jwt_strategy_1 = require("./strategies/refresh-jwt.strategy");
const database_config_1 = require("./config/database.config");
let UserModule = class UserModule {
};
exports.UserModule = UserModule;
exports.UserModule = UserModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
            }),
            typeorm_1.TypeOrmModule.forFeature([user_entity_1.User, user_entity_1.UserProfile, vendor_profile_entity_1.VendorProfile]),
            passport_1.PassportModule,
            jwt_1.JwtModule.registerAsync({
                useFactory: async (configService) => ({
                    secret: configService.get('JWT_SECRET'),
                    signOptions: {
                        expiresIn: configService.get('JWT_EXPIRES_IN', '15m'),
                    },
                }),
                inject: [config_1.ConfigService],
            }),
        ],
        controllers: [user_controller_1.UserController, vendor_controller_1.VendorController],
        providers: [
            user_service_1.UserService,
            vendor_service_1.VendorService,
            jwt_strategy_1.JwtStrategy,
            refresh_jwt_strategy_1.RefreshJwtStrategy,
            ...database_config_1.databaseProviders,
        ],
        exports: [user_service_1.UserService, vendor_service_1.VendorService, ...database_config_1.databaseProviders],
    })
], UserModule);
//# sourceMappingURL=user.module.js.map