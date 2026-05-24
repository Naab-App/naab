import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

const MEDICINE_TAB_FILTER_VALUES = ['all', 'recently'] as const;
export type MedicineTabFilter = (typeof MEDICINE_TAB_FILTER_VALUES)[number];

export const medicinesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(MEDICINE_TAB_FILTER_VALUES),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});
