import { useCallback, useMemo } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  StockItemListItem,
  StockItemListResponse,
  StockStatus
} from '@/lib/convex/data/stock';
import { STOCK_STATUSES } from '@naab/shared/stock';
import { PackageIcon, PlusIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ProductImage } from '@/components/common/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useStockDetailPreload } from '@/hooks/pages/_app/stock/stock-detail-preload';
import { canUseStockRestockAction } from '@/hooks/pages/_app/stock/stock-form-permissions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

export type StockStatusTab = 'all' | StockStatus;

interface StockItem {
  id: string;
  name: string;
  imageUrl: string | null;
  quantity: number;
  status: StockStatus;
  assetValue: string;
}

interface StockPropsHook {
  stockData: StockItemListResponse;
  isStockCatalogEmpty: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  onRestockClick?: (item: StockItem) => void;
  tabFilter: StockStatusTab;
  onTabFilterChange: (value: StockStatusTab) => void;
  columns: ColumnDef<StockItem>[];
}

export function buildStockColumns(t: TFunction): ColumnDef<StockItem>[] {
  return [
    {
      accessorKey: 'name',
      header: t('stock.columns.name'),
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
      accessorKey: 'quantity',
      header: t('stock.columns.quantity'),
      meta: { align: 'center', filterType: 'number' },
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
        filterType: 'enum',
        filterOptions: STOCK_STATUSES.map((value) => ({
          label: t(`stock.status.${value}`),
          value
        }))
      },
      cell: (info) => {
        const status = info.getValue<StockStatus>();
        const variants: Record<
          StockStatus,
          'success' | 'warning' | 'destructive'
        > = {
          in_stock: 'success',
          low_stock: 'warning',
          out_of_stock: 'destructive'
        };

        return (
          <Badge variant={variants[status]}>
            {t(`stock.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'assetValue',
      header: t('stock.columns.assetValue'),
      meta: { align: 'center', filterType: 'number' },
      cell: (info) => (
        <span dir="ltr" className="text-text-primary font-medium">
          {formatCurrency(parseNumeric(info.getValue<string>()))}
        </span>
      )
    }
  ];
}

export type StockHook = ReturnType<typeof useStock>;

export function useStock(props: StockPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const stockDetailPreload = useStockDetailPreload();
  const { tabFilter, onTabFilterChange: handleTabFilterChange } = props;
  const permissions = usePermissions();
  const canUpdateStock =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.STOCK_UPDATE);
  const canRefillStock = canUseStockRestockAction({
    isPermissionsReady: permissions.isPermissionsReady,
    hasStockUpdatePermission: canUpdateStock,
    hasStockRefillPermission: permissions.hasPermission(
      PERMISSIONS.STOCK_REFILL
    )
  });

  const onRestockClick = props.onRestockClick;

  const data = useMemo<StockItem[]>(
    () =>
      props.stockData.data?.map((item: StockItemListItem) => ({
        id: item.id,
        name: item.name,
        imageUrl: item.imageUrl,
        quantity: item.quantity,
        status: item.status,
        assetValue: item.assetValue
      })) ?? [],
    [props.stockData.data]
  );

  const columns: ColumnDef<StockItem>[] = [
    ...props.columns,
    ...(canRefillStock
      ? [
          {
            id: 'actions',
            header: t('stock.columns.actions'),
            meta: { align: 'center' as const, filterable: false }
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

  const action: DataTableAction = {
    label: t('stock.action.addStock'),
    icon: PlusIcon,
    onClick: () => navigate({ to: '/stock/new' })
  };

  const labels = {
    allTabLabel: t('stock.tabs.all'),
    entriesKey: 'stock.labels.entries',
    documentsKey: 'stock.labels.documents',
    entriesIcon: PackageIcon,
    emptyTitle: props.isStockCatalogEmpty
      ? t('stock.labels.emptyMessage')
      : t('stock.labels.criteriaEmptyTitle'),
    emptyDescription: props.isStockCatalogEmpty
      ? t('stock.labels.emptyDescription')
      : t('stock.labels.criteriaEmptyDescription'),
    emptyIcon: PackageIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.stockItems')
  };

  const rowActions: DataTableRowActionsConfig<StockItem> = useMemo(
    () => ({
      mode: 'inline',
      inlineStyle: 'text',
      enableRowContextMenu: true,
      getActions: (item) => [
        {
          key: 'restock',
          label: t('stock.actions.restock'),
          permission: {
            anyOf: [PERMISSIONS.STOCK_UPDATE, PERMISSIONS.STOCK_REFILL]
          },
          inlineButtonVariant: 'primary',
          inlineButtonSize: 'sm',
          onClick: () => onRestockClick?.(item)
        }
      ]
    }),
    [onRestockClick, t]
  );

  const handleRowClick = useCallback(
    (item: StockItem) => {
      if (!canUpdateStock) {
        return;
      }

      navigate({ to: '/stock/$stockId/edit', params: { stockId: item.id } });
    },
    [canUpdateStock, navigate]
  );
  const handleRowHover = useCallback(
    (item: StockItem) => {
      if (canUpdateStock) {
        stockDetailPreload(item.id);
      }
    },
    [canUpdateStock, stockDetailPreload]
  );
  const isRowClickable = useCallback(
    () => canUpdateStock,
    [canUpdateStock]
  );

  return {
    columns,
    data,
    tabs,
    action,
    rowActions,
    labels,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    canUpdateStock,
    tabFilter,
    handleTabFilterChange,
    handleRowClick,
    handleRowHover,
    isRowClickable
  };
}
