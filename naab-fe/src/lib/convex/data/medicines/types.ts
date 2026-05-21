import type { QueryErrorDisplayMode } from '@/lib/convex/client';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

type MedicineListArgs = UnbrandConvexIds<
  FunctionArgs<typeof api.medicines.list>
>;
type MedicineSuggestionArgs = UnbrandConvexIds<
  FunctionArgs<typeof api.medicines.listSuggestions>
>;

export type MedicineResponse = FunctionReturnType<typeof api.medicines.get>;

export type MedicineListResponse = FunctionReturnType<
  typeof api.medicines.list
>;
export type MedicineListItem = MedicineListResponse['data'][number];
export type Medicine = MedicineListItem;

export type MedicationSuggestionListResponse = FunctionReturnType<
  typeof api.medicines.listSuggestions
>;
export type MedicationSuggestion =
  MedicationSuggestionListResponse['data'][number];

export type CreateMedicineRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.medicines.create>>,
  'clinicId'
>;
export type CreateMedicineResponse = FunctionReturnType<
  typeof api.medicines.create
>;

export type UpdateMedicineRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.medicines.update>>,
  'clinicId' | 'medicineId'
>;
export type UpdateMedicineResponse = FunctionReturnType<
  typeof api.medicines.update
>;

export type DeleteMedicineResponse = FunctionReturnType<
  typeof api.medicines.remove
>;

export type GetMedicinesQueryParams = Omit<MedicineListArgs, 'clinicId'>;
export type GetMedicationSuggestionsQueryParams = Omit<
  MedicineSuggestionArgs,
  'clinicId'
>;
export type MedicineSortBy = NonNullable<GetMedicinesQueryParams['sortBy']>;

export interface MedicinesQueryOptions {
  enabled?: boolean;
  errorDisplay?: QueryErrorDisplayMode;
}
