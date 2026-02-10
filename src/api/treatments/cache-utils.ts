import { createCacheUtils, type OptimisticContext } from '../common';
import { treatmentsKeys } from './keys';
import type {
  CreateTreatmentRequest,
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse,
  UpdateTreatmentRequest
} from './types';

type TreatmentListItem = TreatmentListResponse['data'][number];
type TreatmentSummaryItem = TreatmentSummaryListResponse['data'][number];

export type TreatmentOptimisticContext = OptimisticContext<
  TreatmentResponse,
  TreatmentListResponse,
  TreatmentSummaryListResponse
>;

const cacheUtils = createCacheUtils<
  TreatmentResponse,
  TreatmentListResponse,
  CreateTreatmentRequest,
  UpdateTreatmentRequest,
  TreatmentListItem,
  TreatmentSummaryItem,
  TreatmentSummaryListResponse
>({
  keys: {
    all: treatmentsKeys.all,
    lists: treatmentsKeys.lists,
    detail: treatmentsKeys.detail
  },
  createOptimisticItem: (newTreatment) => ({
    id: crypto.randomUUID(),
    organizationId: '',
    name: newTreatment.name,
    code: newTreatment.code ?? null,
    description: newTreatment.description ?? null,
    color: newTreatment.color,
    price: newTreatment.price,
    sortOrder: newTreatment.sortOrder ?? 0,
    isActive: newTreatment.isActive ?? true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: { summaries: treatmentsKeys.summaries },
    createOptimisticSummary: (newTreatment) => ({
      id: crypto.randomUUID(),
      name: newTreatment.name,
      code: newTreatment.code ?? null,
      color: newTreatment.color,
      price: newTreatment.price,
      isActive: newTreatment.isActive ?? true,
      sortOrder: newTreatment.sortOrder ?? 0
    }),
    shouldUpdateSummary: (updates) =>
      updates.name !== undefined ||
      updates.code !== undefined ||
      updates.color !== undefined ||
      updates.price !== undefined ||
      updates.isActive !== undefined ||
      updates.sortOrder !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.name !== undefined && { name: updates.name }),
      ...(updates.code !== undefined && { code: updates.code }),
      ...(updates.color !== undefined && { color: updates.color }),
      ...(updates.price !== undefined && { price: updates.price }),
      ...(updates.isActive !== undefined && { isActive: updates.isActive }),
      ...(updates.sortOrder !== undefined && { sortOrder: updates.sortOrder })
    })
  }
});

export const onMutateCreateTreatment = cacheUtils.onMutateCreate;
export const onMutateUpdateTreatment = cacheUtils.onMutateUpdate;
export const onErrorTreatment = cacheUtils.onError;
export const onSettledTreatment = cacheUtils.onSettled;

export const optimisticUpdateTreatment = cacheUtils.onMutateUpdate;
export const rollbackTreatment = cacheUtils.onError;
