export {
  getApiError,
  getApiErrorMessage,
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';
export { ApiError, isApiError } from '@/lib/errors/api-error';
export {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_DEFAULT_FIELD,
  ERROR_CODE_TO_I18N_KEY,
  ERROR_CODES
} from '@/lib/errors/constants';
export {
  getErrorCodeTranslation,
  getErrorTranslation
} from '@/lib/errors/error-mapper';
export type { FormErrorResult } from '@/lib/errors/form-error-mapper';
export {
  extractFormError,
  mapErrorToFormFields
} from '@/lib/errors/form-error-mapper';
export {
  isReadableErrorMessage,
  sanitizeErrorMessage
} from '@/lib/errors/message-sanitizer';
export type {
  ApiErrorDetails,
  ApiErrorResponse,
  ErrorCode,
  ErrorDetails,
  ErrorDisplayMode,
  ExtractedErrorInfo,
  FieldError,
  FieldErrorInfo,
  HandleErrorOptions,
  HttpError,
  ParsedApiError,
  ValidationErrorDetails
} from '@/lib/errors/types';
