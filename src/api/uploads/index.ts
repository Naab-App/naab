import { hooks } from './hooks';
import { keys } from './keys';
import { functions } from './requests';

export * from './types';

export const uploads = {
  hooks,
  keys,
  functions
};

export { uploadsKeys } from './keys';
export {
  getPresignedUploadUrlFn,
  uploadToPresignedUrlFn,
  deleteFileFn,
  getPublicUrlFromPresignedUrl
} from './requests';
