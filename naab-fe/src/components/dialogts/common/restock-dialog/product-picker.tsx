import { useMemo } from 'react';
import { CheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { ProductImage } from '@/components/common/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { useProductPicker } from '@/hooks/pages/_app/stock/product-picker';
import type { RestockDialogHook } from '@/hooks/pages/_app/stock/restock-dialog';

interface ProductPickerProps {
  restockDialog: RestockDialogHook;
}

export function ProductPicker(props: ProductPickerProps) {
  const { t } = useTranslation();
  const { restockDialog } = props;
  const selectedIds = useMemo(
    () => new Set(restockDialog.itemsMap.keys()),
    [restockDialog.itemsMap]
  );
  const productPicker = useProductPicker({
    branchId: restockDialog.selectedBranchId,
    selectedIds,
    onSelect: restockDialog.addItem,
    onRemove: restockDialog.removeItem
  });
  const getEmptyLabel = (isSearchActive: boolean) => {
    if (productPicker.emptyReason === 'noProducts') {
      return t('stock.restockDialog.noProductsInSystem');
    }
    if (productPicker.emptyReason === 'noVisibleProducts') {
      return t('stock.restockDialog.noProductsToShow');
    }

    return isSearchActive
      ? t('common.dataTable.criteriaEmptyDescription')
      : t('stock.restockDialog.noProducts');
  };

  return (
    <Combobox
      open={productPicker.isOpen}
      onOpenChange={productPicker.handleOpenChange}
      items={productPicker.filteredItems}
      selectedValues={productPicker.selectedIds}
      onItemSelect={productPicker.handleSelect}
      closeOnSelect={false}
      getItemValue={(item) => item.id}
      getItemLabel={(item) => item.name}
      filterItems={false}
      isLoading={productPicker.isLoading}
      loadingLabel={t('common.loading')}
      emptyLabel={getEmptyLabel(false)}
      noResultsLabel={getEmptyLabel(true)}
      matchTriggerWidth={false}
      contentClassName="w-80"
      listClassName="max-h-64"
      motionKey="restock-product-picker-highlight"
      search={{
        value: productPicker.searchQuery,
        onValueChange: productPicker.setSearchQuery,
        placeholder: t('stock.restockDialog.searchPlaceholder'),
        isLoading: productPicker.isFetching,
        autoFocus: true
      }}
      renderTrigger={() => (
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!restockDialog.selectedBranchId}
          onPointerEnter={() => {
            if (restockDialog.selectedBranchId) {
              restockDialog.prefetchProductPicker();
            }
          }}
          onFocus={() => {
            if (restockDialog.selectedBranchId) {
              restockDialog.prefetchProductPicker();
            }
          }}
        >
          {t('stock.restockDialog.addProduct')}
        </Button>
      )}
      renderOption={(item, ctx) => (
        <>
          <ProductImage name={item.name} imageUrl={item.imageUrl} size="md" />
          <TruncateText
            as="p"
            className="min-w-0 flex-1 text-start text-sm font-medium text-text-primary"
          >
            {item.name}
          </TruncateText>
          {ctx.selected && (
            <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
          )}
        </>
      )}
    />
  );
}
