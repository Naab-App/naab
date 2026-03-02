import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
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
    id: `optimistic-treatment-${crypto.randomUUID()}`,
    organizationId: '',
    name: newTreatment.name,
    code: newTreatment.code ?? null,
    description: newTreatment.description ?? null,
    color: newTreatment.color,
    price: String(newTreatment.price),
    sortOrder: newTreatment.sortOrder ?? 0,
    isActive: newTreatment.isActive ?? true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: { summaries: treatmentsKeys.summaries },
    createOptimisticSummary: (newTreatment) => ({
      id: `optimistic-treatment-${crypto.randomUUID()}`,
      name: newTreatment.name,
      code: newTreatment.code ?? null,
      color: newTreatment.color,
      price: String(newTreatment.price),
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
      ...(updates.price !== undefined && { price: String(updates.price) }),
      ...(updates.isActive !== undefined && { isActive: updates.isActive }),
      ...(updates.sortOrder !== undefined && { sortOrder: updates.sortOrder })
    })
  }
});

function toSummaryItem(
  treatment: TreatmentResponse
): TreatmentSummaryListResponse['data'][number] {
  return {
    id: treatment.id,
    name: treatment.name,
    code: treatment.code ?? null,
    color: treatment.color,
    price: treatment.price,
    isActive: treatment.isActive,
    sortOrder: treatment.sortOrder
  };
}

function isMatchingOptimisticListItem(
  item: TreatmentListItem,
  treatment: TreatmentResponse
): boolean {
  return (
    item.id !== treatment.id &&
    item.organizationId === '' &&
    item.name === treatment.name &&
    item.code === (treatment.code ?? null) &&
    item.description === (treatment.description ?? null) &&
    item.color === treatment.color &&
    String(item.price) === String(treatment.price) &&
    item.sortOrder === treatment.sortOrder &&
    item.isActive === treatment.isActive
  );
}

function isMatchingOptimisticSummaryItem(
  item: TreatmentSummaryItem,
  treatment: TreatmentResponse
): boolean {
  return (
    item.id !== treatment.id &&
    item.name === treatment.name &&
    item.code === (treatment.code ?? null) &&
    item.color === treatment.color &&
    String(item.price) === String(treatment.price) &&
    item.sortOrder === treatment.sortOrder &&
    item.isActive === treatment.isActive
  );
}

export const onMutateCreateTreatment = cacheUtils.onMutateCreate;
export const onMutateUpdateTreatment = cacheUtils.onMutateUpdate;
export const onErrorTreatment = cacheUtils.onError;
export const onSettledTreatment = cacheUtils.onSettled;

export function onSuccessCreateTreatment(
  queryClient: QueryClient,
  treatment: TreatmentResponse
): void {
  queryClient.setQueriesData<TreatmentListResponse>(
    { queryKey: treatmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      let removedOptimistic = false;
      const withoutOptimistic = old.data.filter((item) => {
        if (
          !removedOptimistic &&
          isMatchingOptimisticListItem(item, treatment)
        ) {
          removedOptimistic = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutOptimistic.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutOptimistic.map((item, index) =>
              index === existingIndex ? treatment : item
            )
          : [treatment, ...withoutOptimistic];

      const nextTotal =
        removedOptimistic || existingIndex >= 0
          ? old.meta.total
          : old.meta.total + 1;

      return {
        ...old,
        data,
        meta: {
          ...old.meta,
          total: nextTotal
        }
      };
    }
  );

  const summaryItem = toSummaryItem(treatment);
  queryClient.setQueriesData<TreatmentSummaryListResponse>(
    { queryKey: treatmentsKeys.summaries() },
    (old) => {
      if (!old) return old;

      let removedOptimistic = false;
      const withoutOptimistic = old.data.filter((item) => {
        if (
          !removedOptimistic &&
          isMatchingOptimisticSummaryItem(item, treatment)
        ) {
          removedOptimistic = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutOptimistic.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutOptimistic.map((item, index) =>
              index === existingIndex ? summaryItem : item
            )
          : [summaryItem, ...withoutOptimistic];

      return {
        ...old,
        data
      };
    }
  );

  queryClient.setQueryData<TreatmentResponse>(
    treatmentsKeys.detail(treatment.id),
    treatment
  );
}

export function onSettledCreateTreatment(
  queryClient: QueryClient,
  treatmentId?: string
): void {
  queryClient.invalidateQueries({
    queryKey: treatmentsKeys.lists(),
    refetchType: 'none'
  });
  queryClient.invalidateQueries({
    queryKey: treatmentsKeys.summaries(),
    refetchType: 'none'
  });
  if (treatmentId) {
    queryClient.invalidateQueries({
      queryKey: treatmentsKeys.detail(treatmentId),
      refetchType: 'none'
    });
  }
}
