import { UserRole } from '../entities/user.entity';
export declare class ProfileDto {
    firstName: string;
    lastName: string;
    department?: string;
    fmcId?: string;
}
export declare class RegisterDto {
    email: string;
    password: string;
    role: UserRole;
    profile: ProfileDto;
}
