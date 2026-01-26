export { ApiError, isApiError } from './api-error';
export {
  ERROR_CODES,
  ERROR_CODE_TO_I18N_KEY,
  ERROR_CODE_TO_DEFAULT_FIELD,
  DEFAULT_ERROR_MESSAGE
} from './constants';
export { getErrorTranslation, getErrorCodeTranslation } from './error-mapper';
export {
  clearServerErrors,
  extractFormError,
  mapErrorToForm,
  setFormError,
  setRootFormError
} from './form-error-mapper';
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
export {
  getApiError,
  getApiErrorMessage,
  getOAuthErrorMessage,
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';
