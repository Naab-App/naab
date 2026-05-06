export declare const VERIFICATION_CODE_LENGTH = 5;
export declare const VERIFICATION_CODE_MAX_AGE_SECONDS: number;
export declare function createNumericVerificationCode(): string;
export declare const SesOTP: import("@convex-dev/auth/server").EmailConfig<import("convex/server").GenericDataModel>;
