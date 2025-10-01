import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User } from '../entities/user.entity';
import { RegisterDto } from '../dto/register.dto';
import { FirebaseTokenDto } from '../dto/login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
export declare class UserService {
    private readonly userRepository;
    private readonly jwtService;
    private readonly configService;
    private readonly dataSource;
    private readonly firebaseAuth;
    constructor(userRepository: Repository<User>, jwtService: JwtService, configService: ConfigService, dataSource: DataSource);
    register(registerDto: RegisterDto): Promise<AuthResponseDto>;
    login(firebaseTokenDto: FirebaseTokenDto): Promise<AuthResponseDto>;
    refreshToken(refreshToken: string): Promise<{
        accessToken: string;
    }>;
    getUserProfile(userId: string): Promise<User>;
    updateUserProfile(userId: string, updateData: Partial<User>): Promise<User>;
    deactivateUser(userId: string): Promise<void>;
    private generateTokens;
}
