import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const TREATMENT_TAB_FILTER_VALUES = ['all', 'active', 'inactive'] as const;

export type TreatmentTabFilter = (typeof TREATMENT_TAB_FILTER_VALUES)[number];

export const treatmentsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(TREATMENT_TAB_FILTER_VALUES),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});
