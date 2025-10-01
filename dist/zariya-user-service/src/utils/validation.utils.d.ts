export declare class ValidationUtils {
    static validateEmail(email: string): void;
    static validatePassword(password: string): void;
    static validateName(name: string, fieldName: string): void;
    static validateDepartment(department: string): void;
    static validateFmcId(fmcId: string): void;
    static sanitizeString(input: string): string;
    static validatePhoneNumber(phoneNumber?: string): void;
}
