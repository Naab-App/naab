import {
  createSearchValidator,
  optionalEnumSearchParam,
  optionalStringSearchParam
} from '@/schemas/common/search-params';

export const medicinesSearchSchema = createSearchValidator({
  tab: optionalEnumSearchParam(['all', 'recently']),
  filters: optionalStringSearchParam,
  editId: optionalStringSearchParam,
  highlightId: optionalStringSearchParam
});

export type MedicinesSearch = ReturnType<typeof medicinesSearchSchema>;
export type MedicineTabFilter = NonNullable<MedicinesSearch['tab']>;
