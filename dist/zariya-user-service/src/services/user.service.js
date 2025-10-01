"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const user_entity_1 = require("../entities/user.entity");
const firebase_config_1 = require("../config/firebase.config");
const validation_utils_1 = require("../utils/validation.utils");
let UserService = class UserService {
    constructor(userRepository, jwtService, configService, dataSource) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.configService = configService;
        this.dataSource = dataSource;
        this.firebaseAuth = firebase_config_1.FirebaseConfig.getAuth();
    }
    async register(registerDto) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            validation_utils_1.ValidationUtils.validateEmail(registerDto.email);
            validation_utils_1.ValidationUtils.validatePassword(registerDto.password);
            validation_utils_1.ValidationUtils.validateName(registerDto.profile.firstName, 'First name');
            validation_utils_1.ValidationUtils.validateName(registerDto.profile.lastName, 'Last name');
            if (registerDto.profile.department) {
                validation_utils_1.ValidationUtils.validateDepartment(registerDto.profile.department);
            }
            if (registerDto.profile.fmcId) {
                validation_utils_1.ValidationUtils.validateFmcId(registerDto.profile.fmcId);
            }
            const existingUser = await this.userRepository.findOne({
                where: { email: registerDto.email },
            });
            if (existingUser) {
                throw new common_1.ConflictException('User with this email already exists');
            }
            const firebaseUser = await this.firebaseAuth.createUser({
                email: registerDto.email,
                password: registerDto.password,
                emailVerified: false,
            });
            const user = this.userRepository.create({
                id: firebaseUser.uid,
                email: registerDto.email,
                role: registerDto.role,
                profile: {
                    userId: firebaseUser.uid,
                    firstName: registerDto.profile.firstName,
                    lastName: registerDto.profile.lastName,
                    department: registerDto.profile.department,
                    fmcId: registerDto.profile.fmcId,
                },
            });
            await queryRunner.manager.save(user);
            const tokens = await this.generateTokens(user);
            await queryRunner.commitTransaction();
            return {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                user,
            };
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            if (error instanceof common_1.ConflictException && registerDto.email) {
                try {
                    const firebaseUser = await this.firebaseAuth.getUserByEmail(registerDto.email);
                    await this.firebaseAuth.deleteUser(firebaseUser.uid);
                }
                catch (cleanupError) {
                    console.error('Failed to cleanup Firebase user:', cleanupError);
                }
            }
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async login(firebaseTokenDto) {
        try {
            const decodedToken = await this.firebaseAuth.verifyIdToken(firebaseTokenDto.idToken);
            const user = await this.userRepository.findOne({
                where: { id: decodedToken.uid },
                relations: ['profile'],
            });
            if (!user) {
                throw new common_1.NotFoundException('User not found');
            }
            if (!user.isActive) {
                throw new common_1.UnauthorizedException('User account is deactivated');
            }
            const tokens = await this.generateTokens(user);
            return {
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                user,
            };
        }
        catch (error) {
            if (error.code === 'auth/invalid-token') {
                throw new common_1.UnauthorizedException('Invalid Firebase token');
            }
            throw error;
        }
    }
    async refreshToken(refreshToken) {
        try {
            const payload = this.jwtService.verify(refreshToken, {
                secret: this.configService.get('JWT_REFRESH_SECRET'),
            });
            const user = await this.userRepository.findOne({
                where: { id: payload.sub },
                relations: ['profile'],
            });
            if (!user || !user.isActive) {
                throw new common_1.UnauthorizedException('Invalid refresh token');
            }
            const accessToken = this.jwtService.sign({
                sub: user.id,
                email: user.email,
                role: user.role,
            }, {
                secret: this.configService.get('JWT_SECRET'),
                expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
            });
            return { accessToken };
        }
        catch (error) {
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
    }
    async getUserProfile(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['profile'],
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        return user;
    }
    async updateUserProfile(userId, updateData) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['profile'],
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        Object.assign(user, updateData);
        if (updateData.profile) {
            Object.assign(user.profile, updateData.profile);
        }
        return this.userRepository.save(user);
    }
    async deactivateUser(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        user.isActive = false;
        await this.userRepository.save(user);
        await this.firebaseAuth.updateUser(userId, {
            disabled: true,
        });
    }
    async generateTokens(user) {
        const payload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };
        const accessToken = this.jwtService.sign(payload, {
            secret: this.configService.get('JWT_SECRET'),
            expiresIn: this.configService.get('JWT_EXPIRES_IN', '15m'),
        });
        const refreshToken = this.jwtService.sign(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN', '7d'),
        });
        return { accessToken, refreshToken };
    }
};
exports.UserService = UserService;
exports.UserService = UserService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService,
        typeorm_2.DataSource])
], UserService);
//# sourceMappingURL=user.service.js.map