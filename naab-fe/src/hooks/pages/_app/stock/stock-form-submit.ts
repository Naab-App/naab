import type { StockItemResponse } from '@/lib/convex/data/stock';
import type {
  StockFormInputSchema,
  StockFormSchema
} from '@/schemas/pages/_app/stock/stock-form';
import { toast } from 'sonner';
import { parseNumeric } from '@/utils/common/currency';

type ExistingBranchStock = StockItemResponse['branchStocks'][number];

interface StockFormCreateMutation {
  mutateAsync: (payload: {
    name: string;
    imageStorageId: string | null;
    description: string | null;
    assetValue: number;
    lowStockThreshold: number;
    branchStocks?: { branchId: string; quantity: number }[];
  }) => Promise<unknown>;
}

interface StockFormUpdateMutation {
  mutateAsync: (payload: {
    stockItemId: string;
    body: {
      name: string;
      imageStorageId: string | null;
      description: string | null;
      assetValue: number;
      lowStockThreshold: number;
    };
  }) => Promise<unknown>;
}

interface StockFormAddBranchStockMutation {
  mutateAsync: (payload: {
    stockItemId: string;
    body: { branchId: string; quantity: number };
  }) => Promise<unknown>;
}

interface StockFormUpdateBranchStockMutation {
  mutateAsync: (payload: {
    stockItemId: string;
    branchId: string;
    body: { quantity: number };
  }) => Promise<unknown>;
}

function buildStockFormBasePayload(data: StockFormSchema) {
  return {
    name: data.name,
    imageStorageId: data.imageStorageId,
    description: data.description || null,
    assetValue: parseNumeric(data.assetValue ?? 0),
    lowStockThreshold: data.lowStockThreshold ?? 0
  };
}

function buildCreateBranchStocksPayload(data: StockFormSchema) {
  return data.branchStocks
    .filter((branchStock) => branchStock.quantity !== null && branchStock.quantity > 0)
    .map((branchStock) => ({
      branchId: branchStock.branchId,
      quantity: branchStock.quantity ?? 0
    }));
}

async function syncStockFormBranchStockChanges(options: {
  stockItem: StockItemResponse;
  branchStocks: StockFormInputSchema['branchStocks'];
  existingBranchStocks: ExistingBranchStock[];
  addBranchStock: StockFormAddBranchStockMutation;
  updateBranchStock: StockFormUpdateBranchStockMutation;
}) {
  const branchStockMutations: Promise<unknown>[] = [];

  for (const branchStock of options.branchStocks) {
    const existing = options.existingBranchStocks.find(
      (entry: ExistingBranchStock) => entry.branchId === branchStock.branchId
    );
    const newQuantity = branchStock.quantity ?? 0;

    if (existing) {
      if (existing.quantity !== newQuantity) {
        branchStockMutations.push(
          options.updateBranchStock.mutateAsync({
            stockItemId: options.stockItem.id,
            branchId: branchStock.branchId,
            body: { quantity: newQuantity }
          })
        );
      }
      continue;
    }

    if (newQuantity > 0) {
      branchStockMutations.push(
        options.addBranchStock.mutateAsync({
          stockItemId: options.stockItem.id,
          body: {
            branchId: branchStock.branchId,
            quantity: newQuantity
          }
        })
      );
    }
  }

  await Promise.all(branchStockMutations);
}

export async function submitStockFormCreate(options: {
  data: StockFormSchema;
  createStockItem: StockFormCreateMutation;
  onSuccess: () => void;
  onError: () => void;
}) {
  const branchStocksPayload = buildCreateBranchStocksPayload(options.data);

  try {
    await options.createStockItem.mutateAsync({
      ...buildStockFormBasePayload(options.data),
      branchStocks:
        branchStocksPayload.length > 0 ? branchStocksPayload : undefined
    });
    options.onSuccess();
  } catch {
    options.onError();
  }
}

export async function submitStockFormUpdate(options: {
  data: StockFormSchema;
  stockItem: StockItemResponse;
  canManageBranchStock: boolean;
  existingBranchStocks: ExistingBranchStock[];
  updateStockItem: StockFormUpdateMutation;
  addBranchStock: StockFormAddBranchStockMutation;
  updateBranchStock: StockFormUpdateBranchStockMutation;
  onSuccess: () => void;
  onError: () => void;
}) {
  try {
    await options.updateStockItem.mutateAsync({
      stockItemId: options.stockItem.id,
      body: buildStockFormBasePayload(options.data)
    });

    if (options.canManageBranchStock) {
      await syncStockFormBranchStockChanges({
        stockItem: options.stockItem,
        branchStocks: options.data.branchStocks,
        existingBranchStocks: options.existingBranchStocks,
        addBranchStock: options.addBranchStock,
        updateBranchStock: options.updateBranchStock
      });
    }

    options.onSuccess();
  } catch {
    options.onError();
  }
}

export function showStockFormSuccessToast(mode: 'create' | 'edit', t: (key: string) => string) {
  toast.success(
    t(mode === 'create' ? 'stock.form.createSuccess' : 'stock.form.updateSuccess')
  );
}

export function showStockFormErrorToast(mode: 'create' | 'edit', t: (key: string) => string) {
  toast.error(
    t(mode === 'create' ? 'stock.form.createError' : 'stock.form.updateError')
  );
}
