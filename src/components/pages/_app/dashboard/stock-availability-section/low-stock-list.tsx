import { useMemo } from 'react';

import { api } from '@/api';
import type {
  BranchStockListResponse,
  StockItemListItem
} from '@/api/stock/types';
import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { type LowStockBranchItem, StockItem } from './stock-item';
import { Skeleton } from '@/components/ui/skeleton';

interface LowStockListProps {
  items: StockItemListItem[];
  onRestock: (item: LowStockBranchItem) => void;
  showQuantity: boolean;
}

export function LowStockList(props: LowStockListProps) {
  const { t } = useTranslation();

  const { data: branchesData, isLoading: isBranchesLoading } =
    api.branches.hooks.useGetBranches({ limit: 100 }, { staleTime: 30000 });
  const branchNameById = useMemo(() => {
    const branches = branchesData?.data ?? [];
    return new Map(branches.map((b) => [b.id, b.name] as const));
  }, [branchesData]);

  const branchStockQueries = useQueries({
    queries: props.items.map((item) => ({
      ...api.stock.queryOptions.branchStocks(item.id),
      staleTime: 30000
    }))
  });

  const isLoading =
    isBranchesLoading || branchStockQueries.some((query) => query.isLoading);
  const branchStockDataList = branchStockQueries.map(
    (query) => query.data as BranchStockListResponse | undefined
  );

  const expandedItems = useMemo(() => {
    const result: LowStockBranchItem[] = [];

    props.items.forEach((stockItem, index) => {
      const branchStocksData = branchStockDataList[index];
      const branchStocks = branchStocksData?.data ?? [];

      const lowStockBranches = branchStocks.filter(
        (bs) => bs.status === 'low_stock' || bs.status === 'out_of_stock'
      );

      lowStockBranches.forEach((bs) => {
        result.push({
          stockItemId: stockItem.id,
          stockItemName: stockItem.name,
          branchId: bs.branchId,
          branchName: branchNameById.get(bs.branchId) ?? bs.branchName ?? '',
          quantity: bs.quantity,
          assetValue: stockItem.assetValue
        });
      });
    });

    return result.slice(0, 5);
  }, [props.items, branchStockDataList, branchNameById]);

  if (props.items.length === 0) return null;

  if (isLoading) {
    return (
      <div className="flex flex-col gap-y-2">
        <div className="flex items-center justify-between">
          <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
            {t('dashboard.stockAvailability.lowStockSection')}
          </span>
        </div>
        <div className="flex flex-col gap-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (expandedItems.length === 0) return null;

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between">
        <span className="text-text-tertiary text-[10px] md:text-xs font-medium uppercase tracking-wide">
          {t('dashboard.stockAvailability.lowStockSection')}
        </span>
      </div>
      <div className="flex flex-col gap-y-2">
        {expandedItems.map((item) => (
          <StockItem
            key={`${item.stockItemId}-${item.branchId}`}
            item={item}
            onRestock={props.onRestock}
            showQuantity={props.showQuantity}
          />
        ))}
      </div>
    </div>
  );
}
