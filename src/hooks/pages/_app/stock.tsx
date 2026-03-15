import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { StockItemListResponse, StockStatus } from '@/api/stock/types';
import { PackageIcon, PlusIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { ProductImage } from '@/components/common/product-image';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { formatCurrency } from '@/utils/common/currency';

export type StockStatusTab = 'all' | StockStatus;

export interface StockItem {
  id: string;
  name: string;
  category: string | null;
  imageUrl: string | null;
  sku: string | null;
  vendor: string | null;
  quantity: number;
  status: StockStatus;
  assetValue: string;
}

const DEFAULT_TAB_FILTER = 'all';

interface UseStockOptions {
  stockData: StockItemListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  onRestockClick?: (item: StockItem) => void;
}

export type StockHook = ReturnType<typeof useStock>;

export function useStock(options: UseStockOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/stock' });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StockStatusTab;

  const { hasPermission } = usePermissions();
  const canCreateStock = hasPermission(PERMISSIONS.STOCK_CREATE);
  const canUpdateStock = hasPermission(PERMISSIONS.STOCK_UPDATE);
  const onRestockClick = options.onRestockClick;

  const data: StockItem[] =
    options.stockData.data?.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category ?? null,
      imageUrl: item.imageUrl ?? null,
      sku: item.sku ?? null,
      vendor: item.vendor ?? null,
      quantity: item.totalQuantity ?? item.quantity ?? 0,
      status: (item.status ?? 'in_stock') as StockStatus,
      assetValue: item.assetValue
    })) ?? [];

  const getStatusBadge = (status: StockStatus) => {
    const variants: Record<StockStatus, 'success' | 'warning' | 'destructive'> =
      {
        in_stock: 'success',
        low_stock: 'warning',
        out_of_stock: 'destructive'
      };

    return (
      <Badge variant={variants[status]}>{t(`stock.status.${status}`)}</Badge>
    );
  };

  const columns: ColumnDef<StockItem>[] = [
    {
      accessorKey: 'name',
      header: t('stock.columns.name'),
      meta: DATA_TABLE_SKELETONS.avatarText(['68%', '36%']),
      cell: (info) => {
        const item = info.row.original;

        return (
          <div className="flex items-center gap-3">
            {item.imageUrl ? (
              <ProductImage
                name={item.name}
                imageUrl={item.imageUrl}
                size="md"
                className="rounded-md"
              />
            ) : (
              <div className="bg-background-elevated shrink-0 flex h-10 w-10 items-center justify-center rounded-md">
                <PackageIcon className="text-muted-foreground h-5 w-5" />
              </div>
            )}
            <TruncateText className="text-text-primary font-medium">
              {item.name}
            </TruncateText>
          </div>
        );
      }
    },
    {
      accessorKey: 'category',
      header: t('stock.columns.category'),
      meta: DATA_TABLE_SKELETONS.text(['56%']),
      cell: (info) => {
        const category = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {category ?? '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'sku',
      header: t('stock.columns.sku'),
      meta: DATA_TABLE_SKELETONS.text(['4.75rem']),
      cell: (info) => {
        const sku = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {sku ?? '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'vendor',
      header: t('stock.columns.vendor'),
      meta: DATA_TABLE_SKELETONS.text(['58%']),
      cell: (info) => {
        const vendor = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {vendor ?? '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'quantity',
      header: t('stock.columns.quantity'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.number()
      },
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {info.getValue<number>()}
        </span>
      )
    },
    {
      accessorKey: 'status',
      header: t('stock.columns.status'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.badge(['5rem'])
      },
      cell: (info) => getStatusBadge(info.getValue<StockStatus>())
    },
    {
      accessorKey: 'assetValue',
      header: t('stock.columns.assetValue'),
      meta: {
        align: 'center',
        ...DATA_TABLE_SKELETONS.currency()
      },
      cell: (info) => (
        <span dir="ltr" className="text-text-primary font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    ...(canUpdateStock
      ? [
          {
            id: 'actions',
            header: t('stock.columns.actions'),
            meta: {
              align: 'center' as const,
              ...DATA_TABLE_SKELETONS.iconActions(['4.25rem'])
            }
          }
        ]
      : [])
  ];

  const tabs: DataTableTabsConfig<StockItem> = {
    field: 'status',
    tabs: [
      { label: t('stock.tabs.inStock'), value: 'in_stock' },
      { label: t('stock.tabs.lowStock'), value: 'low_stock' },
      { label: t('stock.tabs.outOfStock'), value: 'out_of_stock' }
    ]
  };

  const action: DataTableAction | null = canCreateStock
    ? {
        label: t('stock.action.addStock'),
        icon: PlusIcon,
        onClick: () => navigate({ to: '/stock/new' }),
        permission: PERMISSIONS.STOCK_CREATE
      }
    : null;

  const labels = {
    allTabLabel: t('stock.tabs.all'),
    entriesKey: 'stock.labels.entries',
    documentsKey: 'stock.labels.documents',
    entriesIcon: PackageIcon,
    previousLabel: t('stock.labels.previous'),
    nextLabel: t('stock.labels.next'),
    emptyTitle: t('stock.labels.emptyMessage'),
    emptyDescription: t('stock.labels.emptyDescription'),
    emptyIcon: PackageIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.stockItems')
  };

  const rowActions: DataTableRowActionsConfig<StockItem> | undefined = useMemo(
    () =>
      canUpdateStock
        ? {
            mode: 'inline',
            inlineStyle: 'text',
            enableRowContextMenu: true,
            getActions: (item) => [
              {
                key: 'restock',
                label: t('stock.actions.restock'),
                inlineButtonVariant: 'primary',
                inlineButtonSize: 'sm',
                onClick: () => onRestockClick?.(item)
              }
            ]
          }
        : undefined,
    [canUpdateStock, onRestockClick, t]
  );

  const handleTabFilterChange = (value: StockStatusTab) => {
    navigate({
      to: '/stock',
      search: (prev) => ({
        ...prev,
        tab: value === DEFAULT_TAB_FILTER ? undefined : value
      })
    });
  };

  const entityActions = useEntityActions('stock');

  const handleRowClick = (item: StockItem) => {
    navigate({ to: '/stock/$stockId/edit', params: { stockId: item.id } });
  };

  const handleRowHover = useCallback(
    (item: StockItem) => {
      entityActions.prefetch({ id: item.id, name: item.name });
    },
    [entityActions]
  );

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: options.isLoading ?? false,
    isFetching: options.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canUpdateStock ? handleRowClick : undefined,
    handleRowHover
  };
}
