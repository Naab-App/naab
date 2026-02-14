import { useEffect, useMemo } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { StockItemListResponse, StockStatus } from '@/api/stock/types';
import { PackageIcon, PlusIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { usePermissions } from '@/hooks/common/use-permissions';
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
  assetValue: number;
}

const DEFAULT_TAB_FILTER = 'all';

interface UseStockParams {
  stockData: StockItemListResponse;
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  onRestockClick?: (item: StockItem) => void;
  serverPagination?: ServerPaginationConfig;
}

export type StockHook = ReturnType<typeof useStock>;

export function useStock(params: UseStockParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/stock' });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StockStatusTab;

  const { hasPermission } = usePermissions();
  const canCreateStock = hasPermission(PERMISSIONS.STOCK_CREATE);
  const canUpdateStock = hasPermission(PERMISSIONS.STOCK_UPDATE);
  const onRestockClick = params.onRestockClick;

  const data: StockItem[] =
    params.stockData.data?.map((item) => ({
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
      cell: (info) => {
        const item = info.row.original;

        return (
          <div className="flex items-center gap-3">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                loading="lazy"
                className="h-10 w-10 rounded-md object-cover"
              />
            ) : (
              <div className="bg-muted flex h-10 w-10 items-center justify-center rounded-md">
                <PackageIcon className="text-muted-foreground h-5 w-5" />
              </div>
            )}
            <span className="text-text-primary font-medium">{item.name}</span>
          </div>
        );
      }
    },
    {
      accessorKey: 'category',
      header: t('stock.columns.category'),
      cell: (info) => {
        const category = info.getValue<string | null>();

        return <span className="text-text-primary">{category ?? '-'}</span>;
      }
    },
    {
      accessorKey: 'sku',
      header: t('stock.columns.sku'),
      cell: (info) => {
        const sku = info.getValue<string | null>();

        return <span className="text-text-primary">{sku ?? '-'}</span>;
      }
    },
    {
      accessorKey: 'vendor',
      header: t('stock.columns.vendor'),
      cell: (info) => {
        const vendor = info.getValue<string | null>();

        return <span className="text-text-primary">{vendor ?? '-'}</span>;
      }
    },
    {
      accessorKey: 'quantity',
      header: t('stock.columns.quantity'),
      meta: { align: 'center' },
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {info.getValue<number>()}
        </span>
      )
    },
    {
      accessorKey: 'status',
      header: t('stock.columns.status'),
      meta: { align: 'center' },
      cell: (info) => getStatusBadge(info.getValue<StockStatus>())
    },
    {
      accessorKey: 'assetValue',
      header: t('stock.columns.assetValue'),
      meta: { align: 'center' },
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
            meta: { align: 'center' }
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
    searchPlaceholder: t('stock.labels.searchPlaceholder')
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

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/stock',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: StockStatusTab) => {
    navigate({ to: '/stock', search: (prev) => ({ ...prev, tab: value }) });
  };

  const handleRowClick = (item: StockItem) => {
    navigate({ to: '/stock/$stockId/edit', params: { stockId: item.id } });
  };

  const filterFields: FilterFieldDefinition[] = [
    { id: 'name', label: t('stock.columns.name'), type: 'string' },
    { id: 'category', label: t('stock.columns.category'), type: 'string' },
    { id: 'sku', label: t('stock.columns.sku'), type: 'string' },
    { id: 'vendor', label: t('stock.columns.vendor'), type: 'string' },
    { id: 'quantity', label: t('stock.columns.quantity'), type: 'number' },
    {
      id: 'status',
      label: t('stock.columns.status'),
      type: 'enum',
      options: [
        { label: t('stock.tabs.inStock'), value: 'in_stock' },
        { label: t('stock.tabs.lowStock'), value: 'low_stock' },
        { label: t('stock.tabs.outOfStock'), value: 'out_of_stock' }
      ]
    },
    { id: 'assetValue', label: t('stock.columns.assetValue'), type: 'number' }
  ];

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    filterFields,
    isFetching: params.isFetching ?? false,
    tabFilter,
    handleTabFilterChange,
    handleRowClick: canUpdateStock ? handleRowClick : undefined,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination
  };
}
