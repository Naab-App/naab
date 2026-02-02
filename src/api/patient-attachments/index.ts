import { hooks } from './hooks';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';

export * from './types';
export * from './cache-utils';

export const patientAttachments = {
  hooks,
  keys,
  queryOptions,
  functions
};

export { patientAttachmentsKeys } from './keys';
export {
  getPatientAttachmentsFn,
  getPatientAttachmentFn,
  createPatientAttachmentFn,
  updatePatientAttachmentFn,
  deletePatientAttachmentFn
} from './requests';
export {
  patientAttachmentsQueryOptions,
  patientAttachmentQueryOptions
} from './query-options';
