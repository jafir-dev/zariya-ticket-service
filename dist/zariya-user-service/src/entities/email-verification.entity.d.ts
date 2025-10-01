export declare enum EmailVerificationStatus {
    PENDING = "PENDING",
    VERIFIED = "VERIFIED",
    EXPIRED = "EXPIRED"
}
export declare class EmailVerification {
    id: number;
    userId: string;
    token: string;
    status: EmailVerificationStatus;
    expiresAt: Date;
    verifiedAt: Date;
    createdAt: Date;
}
