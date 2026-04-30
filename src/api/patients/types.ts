import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type DentitionType = 'adult' | 'child';

export type PatientDashboardStatus =
  | 'active'
  | 'followUp'
  | 'completed'
  | 'inactive';

export interface PatientFamilySummary {
  id: string;
  name: string;
}

type PatientBaseResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'] & {
    lastVisitAt?: string | null;
    lateVisitCount?: number;
    dentitionType?: DentitionType;
    family?: PatientFamilySummary | null;
  };

type RawPatientListResponse =
  paths['/api/v1/patients']['get']['responses']['200']['content']['application/json'];

export type PatientListResponse = Omit<RawPatientListResponse, 'data'> & {
  data: PatientBaseResponse[];
};

export type PatientSummaryListResponse =
  paths['/api/v1/patients/summary']['get']['responses']['200']['content']['application/json'];

export type PatientResponse = PatientBaseResponse;

export type PatientDentistsResponse =
  paths['/api/v1/patients/{patientId}/dentists']['get']['responses']['200']['content']['application/json'];

export type CreatePatientRequest = NonNullable<
  paths['/api/v1/patients']['post']['requestBody']
>['content']['application/json'] & {
  dentitionType?: DentitionType;
};
export type CreatePatientResponse = PatientBaseResponse;

type UpdatePatientRequestBase = NonNullable<
  paths['/api/v1/patients/{patientId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdatePatientRequest = UpdatePatientRequestBase & {
  isActive?: boolean;
  dentitionType?: DentitionType;
};
export type UpdatePatientResponse = PatientBaseResponse;
export type RestorePatientResponse = PatientBaseResponse;

export type PatientSortBy =
  | 'createdAt'
  | 'fullName'
  | 'familyName'
  | 'gender'
  | 'phone'
  | 'totalInvoiced'
  | 'totalPaid'
  | 'totalUnpaid'
  | 'availableBalance'
  | 'status'
  | 'lastVisitAt';

export type GetPatientsQueryParams = Omit<
  NonNullable<paths['/api/v1/patients']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder' | 'isActive'
> & {
  isActive?: boolean;
  status?: PatientDashboardStatus;
  mustInclude?: string;
  sortBy?: PatientSortBy;
  sortOrder?: 'asc' | 'desc';
  visitedByDentistId?: string;
  search?: string;
  filter?: string;
};

export type GetPatientsSummaryQueryParams =
  paths['/api/v1/patients/summary']['get']['parameters']['query'];

export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export interface ToothHistoryItem {
  toothNumber: number;
  status: 'healthy' | 'warning' | 'danger';
  comment?: string | null;
  procedureName?: string;
  procedureId?: string;
  visitId?: string;
  visitTitle?: string;
  scheduledAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  treatments: ToothHistoryTreatmentItem[];
}

export interface ToothHistoryTreatmentItem {
  id: string;
  name: string;
  code: string | null;
  color: string;
  isActive: boolean;
}

export interface ToothHistoryResponse {
  data: ToothHistoryItem[];
}

export interface GetToothHistoryQueryParams {
  toothNumber?: number;
}

export interface RegenerateLinkResponse {
  linkCode: string;
  linkToken: string;
}
