import { useCallback, useMemo } from 'react';
import { api } from '@/api';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';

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
  const queryClient = useQueryClient();
  const router = useRouter();
  const { hasPermission } = usePermissions();

  const canClickBranchesRow = hasPermission(PERMISSIONS.BRANCHES_UPDATE);
  const canClickTreatmentsRow =
    hasPermission(PERMISSIONS.MY_VISITS_READ) &&
    hasPermission(PERMISSIONS.MY_VISITS_UPDATE);
  const canClickAllergiesRow = hasPermission(PERMISSIONS.ALLERGIES_UPDATE);
  const canClickStockRow = hasPermission(PERMISSIONS.STOCK_UPDATE);

  const resolveStockHighlightBranchId = useCallback(
    async (stockItemId: string) => {
      const [stockDetail, branchesResponse] = await Promise.all([
        queryClient
          .ensureQueryData(api.stock.queryOptions.detail(stockItemId))
          .catch(() => undefined),
        queryClient
          .ensureQueryData(api.branches.queryOptions.list({ isActive: true }))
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
    [queryClient]
  );

  const prefetch = useCallback(
    (item: EntityActionItem) => {
      switch (entityType) {
        case 'branches': {
          void router.preloadRoute({ to: '/branches' }).catch(() => undefined);
          void queryClient
            .ensureQueryData(api.branches.queryOptions.detail(item.id))
            .catch(() => undefined);
          break;
        }
        case 'treatments': {
          void router.preloadRoute({ to: '/treatments' }).catch(() => undefined);
          void queryClient
            .ensureQueryData(api.treatments.queryOptions.detail(item.id))
            .catch(() => undefined);
          break;
        }
        case 'stock': {
          if (canClickStockRow) {
            void router
              .preloadRoute({
                to: '/stock/$stockId/edit',
                params: { stockId: item.id }
              })
              .catch(() => undefined);
          } else {
            void router.preloadRoute({ to: '/stock' }).catch(() => undefined);
            void queryClient
              .ensureQueryData(api.stock.queryOptions.detail(item.id))
              .catch(() => undefined);
          }
          break;
        }
        case 'medicines': {
          void router.preloadRoute({ to: '/medicines' }).catch(() => undefined);
          void queryClient
            .ensureQueryData(
              api.prescriptionTemplates.queryOptions.detail(item.id)
            )
            .catch(() => undefined);
          break;
        }
        case 'allergies': {
          void router.preloadRoute({ to: '/allergies' }).catch(() => undefined);
          break;
        }
        case 'reports': {
          void router.preloadRoute({ to: '/reports' }).catch(() => undefined);
          break;
        }
      }
    },
    [canClickStockRow, entityType, queryClient, router]
  );

  const click = useCallback(
    (item: EntityActionItem) => {
      const navigateToHighlight = async () => {
        switch (entityType) {
          case 'branches': {
            void router
              .preloadRoute({
                to: '/branches',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: undefined,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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
            void router
              .preloadRoute({
                to: '/treatments',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: undefined,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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
            void router
              .preloadRoute({
                to: '/allergies',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: undefined,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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
            void router
              .preloadRoute({
                to: '/medicines',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: undefined,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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
            void router
              .preloadRoute({
                to: '/reports',
                search: {
                  tab: undefined,
                  filters: undefined,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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

            void router
              .preloadRoute({
                to: '/stock',
                search: {
                  tab: undefined,
                  category: undefined,
                  vendor: undefined,
                  filters: undefined,
                  branchId,
                  highlightId: item.id
                }
              })
              .catch(() => undefined);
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
          if (canClickBranchesRow) {
            void router
              .preloadRoute({
                to: '/branches',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: item.id,
                  highlightId: undefined
                }
              })
              .catch(() => undefined);
            void router.navigate({
              to: '/branches',
              search: {
                tab: undefined,
                filters: undefined,
                editId: item.id,
                highlightId: undefined
              }
            });
          } else {
            void navigateToHighlight();
          }
          break;
        }
        case 'treatments': {
          if (canClickTreatmentsRow) {
            void router
              .preloadRoute({
                to: '/treatments',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: item.id,
                  highlightId: undefined
                }
              })
              .catch(() => undefined);
            void router.navigate({
              to: '/treatments',
              search: {
                tab: undefined,
                filters: undefined,
                editId: item.id,
                highlightId: undefined
              }
            });
          } else {
            void navigateToHighlight();
          }
          break;
        }
        case 'stock': {
          if (canClickStockRow) {
            void router
              .preloadRoute({
                to: '/stock/$stockId/edit',
                params: { stockId: item.id }
              })
              .catch(() => undefined);
            void router.navigate({
              to: '/stock/$stockId/edit',
              params: { stockId: item.id }
            });
          } else {
            void navigateToHighlight();
          }
          break;
        }
        case 'allergies': {
          if (canClickAllergiesRow) {
            void router
              .preloadRoute({
                to: '/allergies',
                search: {
                  tab: undefined,
                  filters: undefined,
                  editId: item.id,
                  highlightId: undefined
                }
              })
              .catch(() => undefined);
            void router.navigate({
              to: '/allergies',
              search: {
                tab: undefined,
                filters: undefined,
                editId: item.id,
                highlightId: undefined
              }
            });
          } else {
            void navigateToHighlight();
          }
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
    [
      canClickAllergiesRow,
      canClickBranchesRow,
      canClickStockRow,
      canClickTreatmentsRow,
      entityType,
      resolveStockHighlightBranchId,
      router
    ]
  );

  return useMemo(() => ({ prefetch, click }), [prefetch, click]);
}
