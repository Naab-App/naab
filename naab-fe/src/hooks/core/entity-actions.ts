import { useCallback, useMemo } from 'react';
import { useRouter } from '@tanstack/react-router';

export type EntityActionType =
  | 'branches'
  | 'reports'
  | 'treatments'
  | 'medicines'
  | 'stock'
  | 'allergies';

interface EntityActionItem {
  id: string;
}

const LIST_ROUTE = {
  branches: '/branches',
  treatments: '/treatments',
  allergies: '/allergies',
  medicines: '/medicines',
  reports: '/reports'
} as const satisfies Record<Exclude<EntityActionType, 'stock'>, string>;

const CLEARED_LIST_SEARCH = {
  tab: undefined,
  filters: undefined
} as const;

function listSearchParams(
  entityType: Exclude<EntityActionType, 'stock'>,
  itemId: string
) {
  if (entityType === 'reports') {
    return { ...CLEARED_LIST_SEARCH, highlightId: itemId };
  }
  if (entityType === 'medicines') {
    return {
      ...CLEARED_LIST_SEARCH,
      editId: undefined,
      highlightId: itemId
    };
  }

  return {
    ...CLEARED_LIST_SEARCH,
    editId: itemId,
    highlightId: undefined
  };
}

export function useEntityActions(entityType: EntityActionType) {
  const router = useRouter();

  const click = useCallback(
    (item: EntityActionItem) => {
      if (entityType === 'stock') {
        void router.navigate({
          to: '/stock/$stockId/edit',
          params: { stockId: item.id }
        });

        return;
      }

      void router.navigate({
        to: LIST_ROUTE[entityType],
        search: listSearchParams(entityType, item.id)
      });
    },
    [entityType, router]
  );

  return useMemo(() => ({ click }), [click]);
}
