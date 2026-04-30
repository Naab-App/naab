import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type PrescriptionResponse =
  paths['/api/v1/medicines/{medicineId}']['get']['responses']['200']['content']['application/json'];

export type PrescriptionListResponse =
  paths['/api/v1/medicines']['get']['responses']['200']['content']['application/json'];

export type PrescriptionStatus = PrescriptionResponse['status'];

export type PrescriptionMedicationResponse =
  PrescriptionResponse['medications'][number];

export type PrescriptionListFilters = NonNullable<
  paths['/api/v1/medicines']['get']['parameters']['query']
>;

export type CreatePrescriptionRequest = NonNullable<
  paths['/api/v1/medicines']['post']['requestBody']
>['content']['application/json'];

export type UpdatePrescriptionRequest = NonNullable<
  paths['/api/v1/medicines/{medicineId}']['patch']['requestBody']
>['content']['application/json'];

export type DeletePrescriptionResponse =
  paths['/api/v1/medicines/{medicineId}']['delete']['responses']['200']['content']['application/json'];

export type MedicationInput = NonNullable<
  UpdatePrescriptionRequest['medications']
>[number];

export type PrescriptionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryKey' | 'queryFn'
>;
