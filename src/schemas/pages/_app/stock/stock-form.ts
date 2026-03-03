import type { TFunction } from 'i18next';
import z from 'zod';

const STOCK = {
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 255,
  CATEGORY_MAX_LENGTH: 100,
  SKU_MAX_LENGTH: 50,
  VENDOR_MAX_LENGTH: 255,
  DESCRIPTION_MAX_LENGTH: 2000
} as const;

export function createStockFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .transform((val) => val.trim())
      .pipe(
        z
          .string()
          .min(STOCK.NAME_MIN_LENGTH, {
            message: t('stock.form.validation.nameRequired')
          })
          .max(STOCK.NAME_MAX_LENGTH, {
            message: t('stock.form.validation.nameMax')
          })
      ),
    category: z.string().max(STOCK.CATEGORY_MAX_LENGTH, {
      message: t('stock.form.validation.categoryMax')
    }),
    imageUrl: z.union([
      z.literal(''),
      z.string().url({ message: t('stock.form.validation.imageUrlInvalid') })
    ]),
    sku: z.string().max(STOCK.SKU_MAX_LENGTH, {
      message: t('stock.form.validation.skuMax')
    }),
    vendor: z.string().max(STOCK.VENDOR_MAX_LENGTH, {
      message: t('stock.form.validation.vendorMax')
    }),
    description: z.string().max(STOCK.DESCRIPTION_MAX_LENGTH, {
      message: t('stock.form.validation.descriptionMax')
    }),
    assetValue: z
      .number({ message: t('stock.form.validation.priceRequired') })
      .nullable()
      .refine((val) => val !== null, {
        message: t('stock.form.validation.priceRequired')
      })
      .refine((val) => val === null || (val >= 0 && Number.isFinite(val)), {
        message: t('stock.form.validation.priceNonNegative')
      }),
    lowStockThreshold: z
      .number()
      .int({ message: t('stock.form.validation.lowStockThresholdInteger') })
      .min(0, { message: t('stock.form.validation.lowStockThresholdMin') })
      .nullable(),
    branchStocks: z.array(
      z.object({
        branchId: z.string().uuid(),
        quantity: z
          .number()
          .int({ message: t('stock.form.validation.quantityInteger') })
          .min(0, { message: t('stock.form.validation.quantityMin') })
          .nullable()
      })
    )
  });
}

export type StockFormSchema = z.infer<ReturnType<typeof createStockFormSchema>>;
export type StockFormInputSchema = z.input<
  ReturnType<typeof createStockFormSchema>
>;
