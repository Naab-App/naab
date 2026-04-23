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
    category: z
      .string()
      .trim()
      .max(STOCK.CATEGORY_MAX_LENGTH, {
        message: t('stock.form.validation.categoryMax')
      }),
    imageUrl: z.union([
      z.literal(''),
      z
        .string()
        .trim()
        .url({ message: t('stock.form.validation.imageUrlInvalid') })
    ]),
    imageStorageId: z.string().nullable(),
    sku: z
      .string()
      .trim()
      .max(STOCK.SKU_MAX_LENGTH, {
        message: t('stock.form.validation.skuMax')
      }),
    vendor: z
      .string()
      .trim()
      .max(STOCK.VENDOR_MAX_LENGTH, {
        message: t('stock.form.validation.vendorMax')
      }),
    description: z
      .string()
      .trim()
      .max(STOCK.DESCRIPTION_MAX_LENGTH, {
        message: t('stock.form.validation.descriptionMax')
      }),
    assetValue: z
      .number({ message: t('stock.form.validation.priceRequired') })
      .max(99999, { message: t('common.validation.numberExceededMax') })
      .nullable()
      .refine((val) => val !== null, {
        message: t('stock.form.validation.priceRequired')
      })
      .refine((val) => val === null || (val >= 0 && Number.isFinite(val)), {
        message: t('stock.form.validation.minZero')
      }),
    lowStockThreshold: z
      .number({ message: t('stock.form.validation.lowStockThresholdRequired') })
      .int({ message: t('common.validation.numberExceededMax') })
      .min(0, { message: t('stock.form.validation.minZero') })
      .max(99999, { message: t('common.validation.numberExceededMax') })
      .nullable()
      .refine((val) => val !== null, {
        message: t('stock.form.validation.lowStockThresholdRequired')
      }),
    branchStocks: z.array(
      z.object({
        branchId: z.string().uuid(),
        quantity: z
          .number()
          .int({ message: t('common.validation.numberExceededMax') })
          .min(0, { message: t('stock.form.validation.minZero') })
          .max(99999, { message: t('common.validation.numberExceededMax') })
          .nullable()
      })
    )
  });
}

export type StockFormSchema = z.infer<ReturnType<typeof createStockFormSchema>>;
export type StockFormInputSchema = z.input<
  ReturnType<typeof createStockFormSchema>
>;
