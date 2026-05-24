import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const CLINIC_TAB_FILTER_VALUES = [
  'top-doctors',
  'transactions',
  'expenses'
] as const;

export type ClinicTabFilter = (typeof CLINIC_TAB_FILTER_VALUES)[number];

export const DEFAULT_CLINIC_TAB_FILTER =
  'top-doctors' satisfies ClinicTabFilter;

export const clinicSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(CLINIC_TAB_FILTER_VALUES),
  filters: optionalString
});
