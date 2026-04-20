import * as cacheUtils from './cache-utils';
import { hooks } from './hooks';
import { keys } from './keys';
import { prescriptionTemplateQueryOptions } from './query-options';
import { functions } from './requests';

export const prescriptionTemplates = {
  hooks,
  keys,
  queryOptions: prescriptionTemplateQueryOptions,
  functions,
  cacheUtils
};
