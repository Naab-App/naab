import { useCallback, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useRouter } from '@tanstack/react-router';

export type EntityActionType =
  | 'branches'
  | 'reports'
  | 'treatments'
  | 'medicines'
  | 'stock'
  | 'allergies';

export interface EntityActionItem {
  id: string;
  name: string;
}

export interface EntityActions {
  prefetch: (item: EntityActionItem) => void;
  click: (item: EntityActionItem) => void;
}

export function useEntityActions(entityType: EntityActionType): EntityActions {
  const router = useRouter();

  const resolveStockHighlightBranchId = useCallback(
    async (stockItemId: string) => {
      if (!convexClient) {
        return undefined;
      }

      const [stockDetail, branchesResponse] = await Promise.all([
        convexClient
          .query(convexApi.stockItems.getForActiveClinic, {
            stockItemId
          })
          .catch(() => undefined),
        convexClient
          .query(convexApi.branches.listPage, { isActive: true })
          .catch(() => undefined)
      ]);

      const activeBranches = branchesResponse?.data ?? [];
      const defaultBranchId =
        activeBranches.find((branch) => branch.isMain)?.id ??
        activeBranches[0]?.id;
      const branchStocks = stockDetail?.branchStocks ?? [];

      if (branchStocks.length === 0) {
        return defaultBranchId;
      }

      const defaultBranchStock = branchStocks.find(
        (branchStock) => branchStock.branchId === defaultBranchId
      );

      return defaultBranchStock?.branchId ?? branchStocks[0]?.branchId;
    },
    []
  );

  const prefetch = useCallback((_item: EntityActionItem) => undefined, []);

  const click = useCallback(
    (item: EntityActionItem) => {
      const navigateToHighlight = async () => {
        switch (entityType) {
          case 'branches': {
            await router.navigate({
              to: '/branches',
              search: {
                tab: undefined,
                filters: undefined,
                editId: undefined,
                highlightId: item.id
              }
            });
            break;
          }
          case 'treatments': {
            await router.navigate({
              to: '/treatments',
              search: {
                tab: undefined,
                filters: undefined,
                editId: undefined,
                highlightId: item.id
              }
            });
            break;
          }
          case 'allergies': {
            await router.navigate({
              to: '/allergies',
              search: {
                tab: undefined,
                filters: undefined,
                editId: undefined,
                highlightId: item.id
              }
            });
            break;
          }
          case 'medicines': {
            await router.navigate({
              to: '/medicines',
              search: {
                tab: undefined,
                filters: undefined,
                editId: undefined,
                highlightId: item.id
              }
            });
            break;
          }
          case 'reports': {
            await router.navigate({
              to: '/reports',
              search: {
                tab: undefined,
                filters: undefined,
                highlightId: item.id
              }
            });
            break;
          }
          case 'stock': {
            const branchId = await resolveStockHighlightBranchId(item.id);

            await router.navigate({
              to: '/stock',
              search: {
                tab: undefined,
                category: undefined,
                vendor: undefined,
                filters: undefined,
                branchId,
                highlightId: item.id
              }
            });
            break;
          }
        }
      };

      switch (entityType) {
        case 'branches': {
          void router.navigate({
            to: '/branches',
            search: {
              tab: undefined,
              filters: undefined,
              editId: item.id,
              highlightId: undefined
            }
          });
          break;
        }
        case 'treatments': {
          void router.navigate({
            to: '/treatments',
            search: {
              tab: undefined,
              filters: undefined,
              editId: item.id,
              highlightId: undefined
            }
          });
          break;
        }
        case 'stock': {
          void router.navigate({
            to: '/stock/$stockId/edit',
            params: { stockId: item.id }
          });
          break;
        }
        case 'allergies': {
          void router.navigate({
            to: '/allergies',
            search: {
              tab: undefined,
              filters: undefined,
              editId: item.id,
              highlightId: undefined
            }
          });
          break;
        }
        case 'medicines': {
          void navigateToHighlight();
          break;
        }
        case 'reports': {
          void navigateToHighlight();
          break;
        }
      }
    },
    [entityType, resolveStockHighlightBranchId, router]
  );

  return useMemo(() => ({ prefetch, click }), [prefetch, click]);
}
