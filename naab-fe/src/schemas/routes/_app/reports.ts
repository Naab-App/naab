import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';
import { EXPORT_JOB_ENTITY_TYPES } from '@naab/shared/clinical';

export const reportsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', ...EXPORT_JOB_ENTITY_TYPES]),
  filters: optionalString,
  highlightId: optionalString
});

export type ReportsTabFilter = NonNullable<
  ReturnType<typeof reportsSearchSchema>['tab']
>;
