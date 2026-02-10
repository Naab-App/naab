import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './cache-utils';
export * from './types';

export const patientAttachments = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { patientAttachmentsKeys } from './keys';
export {
  patientAttachmentQueryOptions,
  patientAttachmentsQueryOptions
} from './query-options';
export {
  createPatientAttachmentFn,
  deletePatientAttachmentFn,
  getPatientAttachmentFn,
  getPatientAttachmentsFn,
  updatePatientAttachmentFn
} from './requests';
