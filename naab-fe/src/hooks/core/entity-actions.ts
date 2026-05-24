import { useCallback, useMemo } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useRouter } from '@tanstack/react-router';

export type EntityActionType =
  | 'branches'
  | 'reports'
  | 'treatments'
  | 'medicines'
  | 'stock'
  | 'allergies';

type ListEntityActionType = Exclude<EntityActionType, 'stock'>;

type EntityListRoute = Extract<
  FileRouteTypes['fullPaths'],
  | '/branches'
  | '/treatments'
  | '/allergies'
  | '/medicines'
  | '/reports'
>;

interface EntityActionItem {
  id: string;
  name: string;
}

interface EntityActions {
  click: (item: EntityActionItem) => void;
}

const ENTITY_LIST_ROUTE: Record<ListEntityActionType, EntityListRoute> = {
  branches: '/branches',
  treatments: '/treatments',
  allergies: '/allergies',
  medicines: '/medicines',
  reports: '/reports'
};

const CLEARED_LIST_SEARCH = {
  tab: undefined,
  filters: undefined
} as const;

const ENTITY_CLICK_MODE = {
  branches: 'list-edit',
  treatments: 'list-edit',
  allergies: 'list-edit',
  medicines: 'list-highlight',
  reports: 'list-highlight'
} as const satisfies Record<ListEntityActionType, 'list-edit' | 'list-highlight'>;

function listSearchForClick(entityType: ListEntityActionType, itemId: string) {
  if (ENTITY_CLICK_MODE[entityType] === 'list-highlight') {
    return entityType === 'reports'
      ? { ...CLEARED_LIST_SEARCH, highlightId: itemId }
      : {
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

export function useEntityActions(entityType: EntityActionType): EntityActions {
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
        to: ENTITY_LIST_ROUTE[entityType],
        search: listSearchForClick(entityType, item.id)
      });
    },
    [entityType, router]
  );

  return useMemo(() => ({ click }), [click]);
}
