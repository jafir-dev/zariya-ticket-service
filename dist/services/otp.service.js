"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var OtpService_1;
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OtpService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const ticket_entity_1 = require("../entities/ticket.entity");
const user_entity_1 = require("../entities/user.entity");
const ticket_entity_2 = require("../entities/ticket.entity");
const config_1 = require("@nestjs/config");
const crypto = __importStar(require("crypto"));
const mailer_1 = require("@nestjs-modules/mailer");
const redis_1 = require("redis");
let OtpService = OtpService_1 = class OtpService {
    constructor(ticketRepository, userRepository, configService, mailerService) {
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.configService = configService;
        this.mailerService = mailerService;
        this.logger = new common_1.Logger(OtpService_1.name);
        this.otpStore = new Map();
        this.requestTracker = new Map();
        this.monitoringMetrics = {
            totalOtpRequests: 0,
            successfulOtpVerifications: 0,
            failedOtpVerifications: 0,
            emailDeliveryFailures: 0,
            rateLimitHits: 0,
            averageResponseTime: 0,
        };
        this.OTP_LENGTH = 6;
        this.OTP_EXPIRY_MINUTES = 15;
        this.MAX_ATTEMPTS = 3;
        this.MAX_REQUESTS_PER_HOUR = 3;
        this.OTP_RATE_LIMIT_MS = 60 * 60 * 1000;
        this.EMAIL_MAX_RETRIES = 3;
        this.EMAIL_RETRY_DELAY_MS = 1000;
        this.EMAIL_TIMEOUT_MS = 5000;
    }
    async onModuleInit() {
        await this.initializeRedis();
    }
    async initializeRedis() {
        try {
            const redisUrl = this.configService.get('REDIS_URL', 'redis://localhost:6379');
            this.redisClient = (0, redis_1.createClient)({ url: redisUrl });
            this.redisClient.on('error', (err) => {
                this.logger.error('Redis connection error, falling back to memory storage:', err);
            });
            this.redisClient.on('connect', () => {
                this.logger.log('Connected to Redis successfully');
            });
            await this.redisClient.connect();
        }
        catch (error) {
            this.logger.warn('Failed to connect to Redis, using memory storage fallback:', error);
        }
    }
    async requestCompletionOtp(ticketId, technicianId) {
        const startTime = Date.now();
        this.logger.log(`Technician ${technicianId} requesting OTP for ticket ${ticketId}`);
        try {
            this.monitoringMetrics.totalOtpRequests++;
            await this.validateRateLimiting(ticketId, technicianId);
            const ticket = await this.validateTicketAccess(ticketId, technicianId);
            this.validateTicketStatusForOtp(ticket);
            const otp = this.generateSecureOtp();
            const expiresAt = new Date(Date.now() + this.OTP_EXPIRY_MINUTES * 60 * 1000);
            await this.storeOtp(ticketId, otp, expiresAt);
            await this.sendOtpToTenant(ticket, otp, expiresAt);
            await this.trackOtpRequest(ticketId, technicianId);
            const responseTime = Date.now() - startTime;
            this.updateResponseTimeMetrics(responseTime);
            this.logger.log(`OTP generated successfully for ticket ${ticketId}, expires at ${expiresAt}`);
            return {
                success: true,
                message: 'OTP sent to tenant email successfully',
                otpExpiresAt: expiresAt,
            };
        }
        catch (error) {
            if (error instanceof common_1.HttpException && error.getStatus() === common_1.HttpStatus.TOO_MANY_REQUESTS) {
                this.monitoringMetrics.rateLimitHits++;
            }
            throw error;
        }
    }
    async verifyOtpAndCompleteTicket(ticketId, otp, technicianId) {
        const startTime = Date.now();
        this.logger.log(`Verifying OTP for ticket ${ticketId} by technician ${technicianId}`);
        try {
            const ticket = await this.validateTicketAccess(ticketId, technicianId);
            const otpData = await this.getOtpData(ticketId);
            if (!otpData) {
                throw new common_1.HttpException('No OTP found for this ticket', common_1.HttpStatus.NOT_FOUND);
            }
            if (new Date() > otpData.expiresAt) {
                await this.removeOtpData(ticketId);
                throw new common_1.HttpException('OTP has expired', common_1.HttpStatus.GONE);
            }
            if (otpData.attempts >= this.MAX_ATTEMPTS) {
                await this.removeOtpData(ticketId);
                throw new common_1.HttpException('Maximum OTP attempts exceeded', common_1.HttpStatus.TOO_MANY_REQUESTS);
            }
            if (otpData.code !== otp) {
                try {
                    if (this.redisClient?.isOpen) {
                        otpData.attempts++;
                        const key = `otp:${ticketId}`;
                        await this.redisClient.setEx(key, this.OTP_EXPIRY_MINUTES * 60, JSON.stringify(otpData));
                    }
                    else {
                        otpData.attempts++;
                    }
                }
                catch (error) {
                    this.logger.warn(`Failed to update OTP attempt count in Redis: ${error}`);
                    otpData.attempts++;
                }
                this.monitoringMetrics.failedOtpVerifications++;
                throw new common_1.HttpException('Invalid OTP', common_1.HttpStatus.UNAUTHORIZED);
            }
            const result = await this.completeTicketWithOtp(ticketId, ticket);
            this.monitoringMetrics.successfulOtpVerifications++;
            const responseTime = Date.now() - startTime;
            this.updateResponseTimeMetrics(responseTime);
            return result;
        }
        catch (error) {
            if (error instanceof common_1.HttpException &&
                (error.getStatus() === common_1.HttpStatus.UNAUTHORIZED || error.getStatus() === common_1.HttpStatus.GONE)) {
                this.monitoringMetrics.failedOtpVerifications++;
            }
            throw error;
        }
    }
    generateSecureOtp() {
        const buffer = crypto.randomBytes(3);
        const otp = buffer.readUIntBE(0, 3) % 1000000;
        return otp.toString().padStart(6, '0');
    }
    async storeOtp(ticketId, otp, expiresAt) {
        const otpData = {
            code: otp,
            expiresAt,
            attempts: 0,
            requestCount: 1,
            lastRequestAt: new Date(),
            createdAt: new Date(),
        };
        try {
            if (this.redisClient?.isOpen) {
                const key = `otp:${ticketId}`;
                await this.redisClient.setEx(key, this.OTP_EXPIRY_MINUTES * 60, JSON.stringify(otpData));
                this.logger.log(`OTP stored in Redis for ticket ${ticketId}`);
            }
            else {
                this.otpStore.set(ticketId, otpData);
                setTimeout(() => {
                    this.otpStore.delete(ticketId);
                    this.logger.log(`OTP expired and cleaned up for ticket ${ticketId}`);
                }, this.OTP_EXPIRY_MINUTES * 60 * 1000);
            }
        }
        catch (error) {
            this.logger.warn(`Failed to store OTP in Redis, using memory fallback: ${error}`);
            this.otpStore.set(ticketId, otpData);
        }
    }
    async validateRateLimiting(ticketId, technicianId) {
        const now = Date.now();
        const oneHourAgo = now - this.OTP_RATE_LIMIT_MS;
        let requests = this.requestTracker.get(technicianId) || [];
        requests = requests.filter(req => req.timestamp > oneHourAgo);
        const ticketRequests = requests.filter(req => req.ticketId === ticketId);
        if (ticketRequests.length >= this.MAX_REQUESTS_PER_HOUR) {
            throw new common_1.HttpException(`Maximum ${this.MAX_REQUESTS_PER_HOUR} OTP requests per hour allowed for this ticket`, common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        const lastRequest = ticketRequests[ticketRequests.length - 1];
        if (lastRequest && (now - lastRequest.timestamp) < 60 * 1000) {
            throw new common_1.HttpException('Please wait 1 minute between OTP requests', common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
    }
    async trackOtpRequest(ticketId, technicianId) {
        const now = Date.now();
        const request = {
            ticketId,
            userId: technicianId,
            timestamp: now,
        };
        try {
            if (this.redisClient?.isOpen) {
                const key = `otp_requests:${technicianId}`;
                const requestsJson = await this.redisClient.lPush(key, JSON.stringify(request));
                await this.redisClient.expire(key, this.OTP_RATE_LIMIT_MS / 1000);
                await this.cleanupOldRequests(key);
                this.logger.log(`OTP request tracked in Redis for technician ${technicianId}`);
            }
            else {
                const requests = this.requestTracker.get(technicianId) || [];
                requests.push(request);
                this.requestTracker.set(technicianId, requests);
            }
        }
        catch (error) {
            this.logger.warn(`Failed to track OTP request in Redis, using memory fallback: ${error}`);
            const requests = this.requestTracker.get(technicianId) || [];
            requests.push(request);
            this.requestTracker.set(technicianId, requests);
        }
    }
    async cleanupOldRequests(key) {
        try {
            const now = Date.now();
            const oneHourAgo = now - this.OTP_RATE_LIMIT_MS;
            const requests = await this.redisClient.lRange(key, 0, -1);
            const validRequests = requests
                .map(req => JSON.parse(req))
                .filter((req) => req.timestamp > oneHourAgo);
            await this.redisClient.del(key);
            for (const req of validRequests) {
                await this.redisClient.lPush(key, JSON.stringify(req));
            }
        }
        catch (error) {
            this.logger.warn(`Failed to cleanup old requests: ${error}`);
        }
    }
    async getOtpData(ticketId) {
        try {
            if (this.redisClient?.isOpen) {
                const key = `otp:${ticketId}`;
                const otpDataJson = await this.redisClient.get(key);
                if (otpDataJson) {
                    return JSON.parse(otpDataJson);
                }
            }
            else {
                return this.otpStore.get(ticketId) || null;
            }
        }
        catch (error) {
            this.logger.warn(`Failed to get OTP data from Redis, using memory fallback: ${error}`);
            return this.otpStore.get(ticketId) || null;
        }
        return null;
    }
    async removeOtpData(ticketId) {
        try {
            if (this.redisClient?.isOpen) {
                const key = `otp:${ticketId}`;
                await this.redisClient.del(key);
            }
            else {
                this.otpStore.delete(ticketId);
            }
        }
        catch (error) {
            this.logger.warn(`Failed to remove OTP data from Redis, using memory fallback: ${error}`);
            this.otpStore.delete(ticketId);
        }
    }
    async validateTicketAccess(ticketId, technicianId) {
        const ticket = await this.ticketRepository.findOne({
            where: { id: ticketId },
            relations: ['assignee'],
        });
        if (!ticket) {
            throw new common_1.HttpException('Ticket not found', common_1.HttpStatus.NOT_FOUND);
        }
        if (!ticket.assignee || ticket.assignee.id !== technicianId) {
            throw new common_1.HttpException('You are not assigned to this ticket', common_1.HttpStatus.FORBIDDEN);
        }
        return ticket;
    }
    validateTicketStatusForOtp(ticket) {
        if (ticket.status !== ticket_entity_2.TicketStatus.IN_PROGRESS) {
            throw new common_1.HttpException('OTP can only be generated for tickets in progress', common_1.HttpStatus.BAD_REQUEST);
        }
    }
    async sendOtpToTenant(ticket, otp, expiresAt) {
        const startTime = Date.now();
        let lastError = null;
        if (await this.isEmailServiceCircuitOpen()) {
            this.logger.warn(`Email service circuit breaker open, skipping OTP email for ticket ${ticket.id}`);
            throw new common_1.HttpException('Email service temporarily unavailable', common_1.HttpStatus.SERVICE_UNAVAILABLE);
        }
        for (let attempt = 1; attempt <= this.EMAIL_MAX_RETRIES; attempt++) {
            try {
                const tenant = await this.userRepository.findOne({
                    where: { id: ticket.creatorId },
                });
                if (!tenant || !tenant.email) {
                    throw new common_1.HttpException('Tenant email not found', common_1.HttpStatus.NOT_FOUND);
                }
                await Promise.race([
                    this.mailerService.sendMail({
                        to: tenant.email,
                        subject: `Zariya - OTP for Ticket Completion #${ticket.id}`,
                        template: 'otp-notification',
                        context: {
                            tenantName: `${tenant.firstName} ${tenant.lastName}`,
                            ticketId: ticket.id,
                            ticketTitle: ticket.title,
                            otp: otp,
                            expiresAt: expiresAt.toLocaleString(),
                            technicianName: ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}` : 'Technician',
                            propertyName: ticket.propertyName,
                        },
                    }),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Email timeout')), this.EMAIL_TIMEOUT_MS))
                ]);
                const responseTime = Date.now() - startTime;
                this.recordEmailSuccess(responseTime);
                this.logger.log(`OTP email sent to tenant ${tenant.email} for ticket ${ticket.id} (attempt ${attempt})`);
                return;
            }
            catch (error) {
                lastError = error;
                this.logger.warn(`Email attempt ${attempt} failed for ticket ${ticket.id}: ${error}`);
                if (attempt < this.EMAIL_MAX_RETRIES) {
                    await new Promise(resolve => setTimeout(resolve, this.EMAIL_RETRY_DELAY_MS * attempt));
                }
            }
        }
        await this.recordEmailFailure();
        this.logger.error(`All email attempts failed for ticket ${ticket.id}:`, lastError);
        throw new common_1.HttpException('Failed to send OTP email after multiple attempts', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
    }
    async isEmailServiceCircuitOpen() {
        try {
            if (this.redisClient?.isOpen) {
                const circuitKey = 'email_circuit_breaker';
                const failureCount = await this.redisClient.get(circuitKey);
                return parseInt(failureCount || '0') >= 5;
            }
            return false;
        }
        catch (error) {
            this.logger.warn(`Failed to check circuit breaker state: ${error}`);
            return false;
        }
    }
    async recordEmailSuccess(responseTime) {
        try {
            if (this.redisClient?.isOpen) {
                const circuitKey = 'email_circuit_breaker';
                await this.redisClient.del(circuitKey);
            }
            this.updateResponseTimeMetrics(responseTime);
        }
        catch (error) {
            this.logger.warn(`Failed to record email success: ${error}`);
        }
    }
    async recordEmailFailure() {
        try {
            if (this.redisClient?.isOpen) {
                const circuitKey = 'email_circuit_breaker';
                await this.redisClient.incr(circuitKey);
                await this.redisClient.expire(circuitKey, 300);
            }
            this.monitoringMetrics.emailDeliveryFailures++;
        }
        catch (error) {
            this.logger.warn(`Failed to record email failure: ${error}`);
        }
    }
    updateResponseTimeMetrics(responseTime) {
        const totalRequests = this.monitoringMetrics.totalOtpRequests;
        this.monitoringMetrics.averageResponseTime =
            (this.monitoringMetrics.averageResponseTime * totalRequests + responseTime) / (totalRequests + 1);
    }
    getMetrics() {
        return { ...this.monitoringMetrics };
    }
    resetMetrics() {
        this.monitoringMetrics = {
            totalOtpRequests: 0,
            successfulOtpVerifications: 0,
            failedOtpVerifications: 0,
            emailDeliveryFailures: 0,
            rateLimitHits: 0,
            averageResponseTime: 0,
        };
    }
    async completeTicketWithOtp(ticketId, ticket) {
        try {
            ticket.status = ticket_entity_2.TicketStatus.COMPLETED;
            ticket.completionOtp = null;
            const updatedTicket = await this.ticketRepository.save(ticket);
            await this.removeOtpData(ticketId);
            this.logger.log(`Ticket ${ticketId} completed successfully after OTP verification`);
            return {
                success: true,
                message: 'Ticket completed successfully',
                ticket: updatedTicket,
            };
        }
        catch (error) {
            this.logger.error(`Failed to complete ticket ${ticketId} after OTP verification:`, error);
            throw new common_1.HttpException('Failed to complete ticket', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getOtpStatus(ticketId, userId) {
        const otpData = this.otpStore.get(ticketId);
        if (!otpData) {
            return { hasActiveOtp: false };
        }
        if (new Date() > otpData.expiresAt) {
            this.otpStore.delete(ticketId);
            return { hasActiveOtp: false };
        }
        return {
            hasActiveOtp: true,
            expiresAt: otpData.expiresAt,
            attempts: otpData.attempts,
        };
    }
    cleanupExpiredOtps() {
        const now = new Date();
        let cleanedCount = 0;
        for (const [ticketId, otpData] of this.otpStore.entries()) {
            if (now > otpData.expiresAt) {
                this.otpStore.delete(ticketId);
                cleanedCount++;
            }
        }
        if (cleanedCount > 0) {
            this.logger.log(`Cleaned up ${cleanedCount} expired OTPs`);
        }
    }
};
exports.OtpService = OtpService;
exports.OtpService = OtpService = OtpService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(ticket_entity_1.Ticket)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService, typeof (_a = typeof mailer_1.MailerService !== "undefined" && mailer_1.MailerService) === "function" ? _a : Object])
], OtpService);
//# sourceMappingURL=otp.service.js.map