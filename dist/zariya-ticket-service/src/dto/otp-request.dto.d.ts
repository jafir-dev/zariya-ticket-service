export declare class OtpRequestDto {
    ticketId: string;
}
export declare class OtpVerificationDto {
    ticketId: string;
    otp: string;
}
export declare class OtpResponseDto {
    success: boolean;
    message: string;
    otpExpiresAt?: Date;
}
export declare class OtpVerificationResponseDto {
    success: boolean;
    message: string;
    ticket?: any;
}
