import type { QueryClient } from '@/lib/convex/live-state';
import { treatmentsKeys } from './keys';
import type {
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse
} from '../common/api-types';

type TreatmentListItem = TreatmentListResponse['data'][number];
type TreatmentSummaryItem = TreatmentSummaryListResponse['data'][number];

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

function isMatchingProvisionalListItem(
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

function isMatchingProvisionalSummaryItem(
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

export function onSettledTreatment(
  _queryClient: QueryClient,
  _treatmentId?: string
): void {}

export function onSuccessCreateTreatment(
  queryClient: QueryClient,
  treatment: TreatmentResponse
): void {
  queryClient.setQueriesData<TreatmentListResponse>(
    { queryKey: treatmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      let removedProvisional = false;
      const withoutProvisional = old.data.filter((item) => {
        if (
          !removedProvisional &&
          isMatchingProvisionalListItem(item, treatment)
        ) {
          removedProvisional = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutProvisional.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutProvisional.map((item, index) =>
              index === existingIndex ? treatment : item
            )
          : [treatment, ...withoutProvisional];

      const nextTotal =
        removedProvisional || existingIndex >= 0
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

      let removedProvisional = false;
      const withoutProvisional = old.data.filter((item) => {
        if (
          !removedProvisional &&
          isMatchingProvisionalSummaryItem(item, treatment)
        ) {
          removedProvisional = true;

          return false;
        }

        return true;
      });
      const existingIndex = withoutProvisional.findIndex(
        (item) => item.id === treatment.id
      );

      const data =
        existingIndex >= 0
          ? withoutProvisional.map((item, index) =>
              index === existingIndex ? summaryItem : item
            )
          : [summaryItem, ...withoutProvisional];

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

export function onSuccessUpdateTreatment(
  queryClient: QueryClient,
  treatmentId: string,
  treatment: TreatmentResponse
): void {
  const summaryItem = toSummaryItem(treatment);

  queryClient.setQueryData<TreatmentResponse>(
    treatmentsKeys.detail(treatmentId),
    treatment
  );
  queryClient.setQueriesData<TreatmentListResponse>(
    { queryKey: treatmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === treatmentId ? treatment : item
        )
      };
    }
  );
  queryClient.setQueriesData<TreatmentSummaryListResponse>(
    { queryKey: treatmentsKeys.summaries() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((item) =>
          item.id === treatmentId ? summaryItem : item
        )
      };
    }
  );
}

export function onSettledCreateTreatment(
  _queryClient: QueryClient,
  _treatmentId?: string
): void {}
