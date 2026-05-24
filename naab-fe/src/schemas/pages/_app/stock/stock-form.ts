import type { TFunction } from 'i18next';
import z from 'zod';

const MAX_AMOUNT = 99_999;
const NAME_MAX_LENGTH = 255;
const DESCRIPTION_MAX_LENGTH = 2000;

function requiredNonNegativeNumber(
  messages: { required: string; min: string; max: string }
) {
  return z
    .number({ message: messages.required })
    .min(0, { message: messages.min })
    .max(MAX_AMOUNT, { message: messages.max })
    .nullable()
    .refine((val): val is number => val !== null, {
      message: messages.required
    });
}

function requiredNonNegativeInt(
  messages: { required: string; min: string; max: string }
) {
  return z
    .number({ message: messages.required })
    .int({ message: messages.max })
    .min(0, { message: messages.min })
    .max(MAX_AMOUNT, { message: messages.max })
    .nullable()
    .refine((val): val is number => val !== null, {
      message: messages.required
    });
}

function optionalNonNegativeInt(messages: { min: string; max: string }) {
  return z
    .number()
    .int({ message: messages.max })
    .min(0, { message: messages.min })
    .max(MAX_AMOUNT, { message: messages.max })
    .nullable();
}

export function createStockFormSchema(t: TFunction) {
  const maxAmountMessage = t('common.validation.numberExceededMax');
  const minZeroMessage = t('stock.form.validation.minZero');

  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: t('stock.form.validation.nameRequired') })
      .max(NAME_MAX_LENGTH, {
        message: t('stock.form.validation.nameMax')
      }),
    imageUrl: z.union([
      z.literal(''),
      z
        .string()
        .trim()
        .url({ message: t('stock.form.validation.imageUrlInvalid') })
    ]),
    imageStorageId: z.string().nullable(),
    description: z
      .string()
      .trim()
      .max(DESCRIPTION_MAX_LENGTH, {
        message: t('stock.form.validation.descriptionMax')
      }),
    assetValue: requiredNonNegativeNumber({
      required: t('stock.form.validation.priceRequired'),
      min: minZeroMessage,
      max: maxAmountMessage
    }),
    lowStockThreshold: requiredNonNegativeInt({
      required: t('stock.form.validation.lowStockThresholdRequired'),
      min: minZeroMessage,
      max: maxAmountMessage
    }),
    branchStocks: z.array(
      z.object({
        branchId: z.string().uuid(),
        quantity: optionalNonNegativeInt({
          min: minZeroMessage,
          max: maxAmountMessage
        })
      })
    )
  });
}

export type StockFormSchema = z.infer<ReturnType<typeof createStockFormSchema>>;
export type StockFormInputSchema = z.input<
  ReturnType<typeof createStockFormSchema>
>;
