import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const treatmentsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type TreatmentsSearch = ReturnType<typeof treatmentsSearchSchema>;
export type TreatmentTabFilter = NonNullable<TreatmentsSearch['tab']>;
