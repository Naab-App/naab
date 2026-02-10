export {
  getApiError,
  getApiErrorMessage,
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export { ApiError, isApiError } from './api-error';
export {
  DEFAULT_ERROR_MESSAGE,
  ERROR_CODE_TO_DEFAULT_FIELD,
  ERROR_CODE_TO_I18N_KEY,
  ERROR_CODES
} from './constants';
export { getErrorCodeTranslation, getErrorTranslation } from './error-mapper';
export type { FormErrorResult } from './form-error-mapper';
export { extractFormError, mapErrorToFormFields } from './form-error-mapper';
export {
  isReadableErrorMessage,
  sanitizeErrorMessage
} from './message-sanitizer';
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
} from './types';
