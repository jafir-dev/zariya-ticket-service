export declare enum PasswordResetStatus {
    PENDING = "PENDING",
    USED = "USED",
    EXPIRED = "EXPIRED"
}
export declare class PasswordReset {
    id: number;
    userId: string;
    token: string;
    status: PasswordResetStatus;
    expiresAt: Date;
    usedAt: Date;
    createdAt: Date;
}
