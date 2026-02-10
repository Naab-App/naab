import type { TFunction } from 'i18next';
import z from 'zod';

export function createStockFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .min(1, { message: t('stock.form.validation.nameRequired') }),
    category: z.string(),
    imageUrl: z.string(),
    sku: z.string(),
    vendor: z.string(),
    description: z.string(),
    assetValue: z
      .number({ message: t('stock.form.validation.priceRequired') })
      .nullable()
      .refine((val) => val !== null, {
        message: t('stock.form.validation.priceRequired')
      }),
    lowStockThreshold: z.number().nullable(),
    branchStocks: z.array(
      z.object({
        branchId: z.string(),
        quantity: z.number().nullable()
      })
    )
  });
}

export type StockFormSchema = z.infer<ReturnType<typeof createStockFormSchema>>;
export type StockFormInputSchema = z.input<
  ReturnType<typeof createStockFormSchema>
>;
