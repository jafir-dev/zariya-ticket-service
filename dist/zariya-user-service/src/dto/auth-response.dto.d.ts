import { User, UserRole } from '../entities/user.entity';
export declare class AuthResponseDto {
    accessToken: string;
    refreshToken: string;
    user: User;
}
export declare class UserProfileDto {
    id: string;
    email: string;
    phoneNumber?: string;
    role: UserRole;
    profile: {
        firstName: string;
        lastName: string;
        avatarUrl?: string;
        department?: string;
        fmcId?: string;
    };
}
