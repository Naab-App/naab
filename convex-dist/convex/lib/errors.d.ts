import { ConvexError, type Value } from 'convex/values';
import { ERROR_CODES, type ErrorCode, isKnownErrorCode } from '../../src/lib/shared/errors';
export { ERROR_CODES, isKnownErrorCode, type ErrorCode };
export type AppErrorData = {
    code: ErrorCode;
    [key: string]: Value | undefined;
};
export declare class AppError extends ConvexError<AppErrorData> {
    constructor(code: ErrorCode);
    get code(): ErrorCode;
}
export declare function isAppError(error: unknown): error is AppError;
export declare function isAppErrorWithCode<Code extends ErrorCode>(error: unknown, code: Code): error is AppError & {
    data: {
        code: Code;
    };
};
