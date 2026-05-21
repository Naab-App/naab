import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const treatmentsSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'active', 'inactive']),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});

export type TreatmentTabFilter = NonNullable<
  ReturnType<typeof treatmentsSearchSchema>['tab']
>;
