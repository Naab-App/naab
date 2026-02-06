import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type TreatmentPlanListResponse =
  paths['/api/v1/treatment-plans']['get']['responses']['200']['content']['application/json'];

type BaseTreatmentPlanResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['get']['responses']['200']['content']['application/json'];

type BaseProcedure = NonNullable<
  BaseTreatmentPlanResponse['procedures']
>[number];

export type TreatmentPlanProcedure = BaseProcedure & {
  dentistName?: string | null;
};

export type TreatmentPlanResponse = Omit<
  BaseTreatmentPlanResponse,
  'procedures'
> & {
  procedures?: TreatmentPlanProcedure[];
};

export type CreateTreatmentPlanRequest = NonNullable<
  paths['/api/v1/treatment-plans']['post']['requestBody']
>['content']['application/json'];
export type CreateTreatmentPlanResponse =
  paths['/api/v1/treatment-plans']['post']['responses']['201']['content']['application/json'];

export type UpdateTreatmentPlanRequest = NonNullable<
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateTreatmentPlanResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['patch']['responses']['200']['content']['application/json'];

export type AddProcedureRequest = NonNullable<
  paths['/api/v1/treatment-plans/{treatmentPlanId}/procedures']['post']['requestBody']
>['content']['application/json'];
export type AddProcedureResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}/procedures']['post']['responses']['201']['content']['application/json'];

export type UpdateProcedureRequest = NonNullable<
  paths['/api/v1/treatment-plans/{treatmentPlanId}/procedures/{procedureId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateProcedureResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}/procedures/{procedureId}']['patch']['responses']['200']['content']['application/json'];

export type TreatmentPlanSortBy =
  | 'createdAt'
  | 'title'
  | 'status'
  | 'estimatedCost'
  | 'balance'
  | 'dentistName';

export type GetTreatmentPlansQueryParams = Omit<
  NonNullable<paths['/api/v1/treatment-plans']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder'
> & {
  sortBy?: TreatmentPlanSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type TreatmentPlansQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export interface ProcedureStockItem {
  stockItem: {
    id: string;
    name: string;
    category?: string | null;
    imageUrl?: string | null;
    sku?: string | null;
    assetValue: number;
  };
  branchId: string;
  branchName: string;
  quantity: number;
}

export interface ProcedureStockItemsResponse {
  data: ProcedureStockItem[];
}

export interface AssignProcedureStockItem {
  stockItemId: string;
  branchId: string;
  quantity: number;
}

export interface AssignProcedureStockRequest {
  items: AssignProcedureStockItem[];
}
