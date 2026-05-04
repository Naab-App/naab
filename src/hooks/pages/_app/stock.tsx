import { useMemo } from 'react';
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
import { PackageIcon, PlusIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { ProductImage } from '@/components/common/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { canUseStockRestockAction } from '@/hooks/pages/_app/stock/stock-form-permissions';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';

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

interface StockPropsHook {
  stockData: StockItemListResponse;
  isStockCatalogEmpty: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  onRestockClick?: (item: StockItem) => void;
  tabFilter: StockStatusTab;
  onTabFilterChange: (value: StockStatusTab) => void;
}

export type StockHook = ReturnType<typeof useStock>;

export function useStock(props: StockPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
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

  const data: StockItem[] =
    props.stockData.data?.map((item: StockItemListItem) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      imageUrl: item.imageUrl,
      sku: item.sku,
      vendor: item.vendor,
      quantity: item.quantity,
      status: item.status,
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
      cell: (info) => {
        const category = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {category?.trim() ? category : '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'sku',
      header: t('stock.columns.sku'),
      cell: (info) => {
        const sku = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {sku?.trim() ? sku : '-'}
          </TruncateText>
        );
      }
    },
    {
      accessorKey: 'vendor',
      header: t('stock.columns.vendor'),
      cell: (info) => {
        const vendor = info.getValue<string | null>();

        return (
          <TruncateText className="text-text-primary">
            {vendor?.trim() ? vendor : '-'}
          </TruncateText>
        );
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
          {formatCurrency(parseNumeric(info.getValue<string>()))}
        </span>
      )
    },
    ...(canRefillStock
      ? [
          {
            id: 'actions',
            header: t('stock.columns.actions'),
            meta: { align: 'center' as const }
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

  const handleRowClick = (item: StockItem) => {
    if (!canUpdateStock) {
      return;
    }

    navigate({ to: '/stock/$stockId/edit', params: { stockId: item.id } });
  };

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
    handleRowClick
  };
}
