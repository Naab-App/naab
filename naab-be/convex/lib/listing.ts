import { v } from 'convex/values';

export {
  buildMeta,
  clampLimit,
  clampPage,
  compareStrings,
  isBackendFilterNode,
  isDefined,
  matchesBooleanRule,
  matchesDateRule,
  matchesFilterNode,
  matchesNumberRule,
  matchesStringRule,
  normalizeString,
  parseFilterNode,
  parseNumber
} from '@naab/shared/listing';

export type {
  BackendFilterGroup,
  BackendFilterNode,
  BackendFilterRule,
  ListMeta,
  SortOrder
} from '@naab/shared/listing';

export const listMetaValidator = v.object({
  total: v.number(),
  page: v.number(),
  limit: v.number(),
  totalPages: v.number(),
  hasNextPage: v.boolean(),
  hasPrevPage: v.boolean()
});
