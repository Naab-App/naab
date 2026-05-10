export { AppError } from '@/lib/errors/app-error';
export {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_DEFAULT_FIELD,
  getErrorCodeI18nKey
} from '@/lib/errors/catalog';
export { ERROR_CODES, type ErrorCode } from '@naab/shared/errors';
export {
  getAppError,
  getAppErrorMessage,
  getAppErrorMessageMetadata,
  getOAuthErrorMessage,
  handleAppError,
  handleFormAppError
} from '@/lib/errors/handle-app-error';
export {
  handleConvexError,
  isConvexAppError,
  isPermissionError,
  readConvexErrorCode,
  translateConvexErrorCode
} from '@/lib/errors/convex';
export type {
  AppErrorMessageMetadata,
  ErrorDetails,
  ErrorDisplayMode,
  HandleErrorOptions
} from '@/lib/errors/types';
export type {
  ConvexErrorDisplayMode,
  HandleConvexErrorOptions,
  HandleConvexErrorResult
} from '@/lib/errors/convex';
