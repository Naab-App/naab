import type { StockItemResponse } from '@/lib/convex/data/stock';
import type { StockFormInputSchema } from '@/schemas/pages/_app/stock/stock-form';
import type { UseFormReturn } from 'react-hook-form';

interface BranchOption {
  id: string;
}

type ExistingBranchStock = StockItemResponse['branchStocks'][number];

export function buildDefaultBranchStocks(
  branches: BranchOption[],
  existingBranchStocks: ExistingBranchStock[]
): StockFormInputSchema['branchStocks'] {
  return branches.map((branch) => {
    const existing = existingBranchStocks.find(
      (branchStock: ExistingBranchStock) => branchStock.branchId === branch.id
    );

    return {
      branchId: branch.id,
      quantity: existing?.quantity ?? 0
    };
  });
}

export function shouldSyncStockFormBranchStocks(options: {
  currentBranchStocks: StockFormInputSchema['branchStocks'];
  nextBranchStocks: StockFormInputSchema['branchStocks'];
  isDirty: boolean;
}) {
  if (
    options.currentBranchStocks.length !== options.nextBranchStocks.length
  ) {
    return true;
  }

  return options.currentBranchStocks.some((branchStock, index) => {
    const nextBranchStock = options.nextBranchStocks[index];

    if (!nextBranchStock) return true;

    return (
      branchStock?.branchId !== nextBranchStock.branchId ||
      (!options.isDirty &&
        branchStock?.quantity !== nextBranchStock.quantity)
    );
  });
}

export function syncStockFormBranchStocks(
  form: UseFormReturn<StockFormInputSchema>,
  nextBranchStocks: StockFormInputSchema['branchStocks']
) {
  form.setValue('branchStocks', nextBranchStocks, {
    shouldDirty: false,
    shouldTouch: false,
    shouldValidate: false
  });
}
