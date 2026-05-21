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
  name: string;
}

interface EntityActions {
  click: (item: EntityActionItem) => void;
}

const ENTITY_LIST_ROUTE = {
  branches: '/branches',
  treatments: '/treatments',
  allergies: '/allergies',
  medicines: '/medicines',
  reports: '/reports',
  stock: '/stock'
} as const;

const CLEARED_LIST_SEARCH = {
  tab: undefined,
  filters: undefined
} as const;

const HIGHLIGHT_ON_CLICK = new Set<EntityActionType>(['medicines', 'reports']);

export function useEntityActions(entityType: EntityActionType): EntityActions {
  const router = useRouter();

  const click = useCallback(
    (item: EntityActionItem) => {
      if (HIGHLIGHT_ON_CLICK.has(entityType)) {
        void router.navigate({
          to: ENTITY_LIST_ROUTE[entityType],
          search:
            entityType === 'reports'
              ? { ...CLEARED_LIST_SEARCH, highlightId: item.id }
              : {
                  ...CLEARED_LIST_SEARCH,
                  editId: undefined,
                  highlightId: item.id
                }
        });

        return;
      }

      if (entityType === 'stock') {
        void router.navigate({
          to: '/stock/$stockId/edit',
          params: { stockId: item.id }
        });

        return;
      }

      void router.navigate({
        to: ENTITY_LIST_ROUTE[entityType],
        search: {
          ...CLEARED_LIST_SEARCH,
          editId: item.id,
          highlightId: undefined
        }
      });
    },
    [entityType, router]
  );

  return useMemo(() => ({ click }), [click]);
}
