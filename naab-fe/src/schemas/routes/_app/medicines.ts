import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam as optionalString
} from '@/schemas/common/search-params';

export const medicinesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'recently']),
  filters: optionalString,
  editId: optionalString,
  highlightId: optionalString
});

export type MedicineTabFilter = NonNullable<
  ReturnType<typeof medicinesSearchSchema>['tab']
>;
