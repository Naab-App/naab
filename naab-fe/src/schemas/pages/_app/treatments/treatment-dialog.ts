import {
  type UniqueNameDuplicateContext,
  superRefineUniqueName
} from '@/schemas/common/unique-name-refine';
import { HEX_COLOR_REGEX } from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

const MAX_NAME_LENGTH = 120;
const MAX_PRICE = 99_999;

function requiredFormPrice(t: TFunction) {
  const validationKey = 'treatments.addTreatmentDialog.validation';
  const priceRequiredMessage = t(`${validationKey}.priceRequired`);
  const numberExceededMax = t('common.validation.numberExceededMax');

  return z
    .union([
      z.literal(''),
      z.undefined(),
      z
        .number({ message: priceRequiredMessage })
        .int({ message: numberExceededMax })
        .min(0, { message: t(`${validationKey}.priceMin`) })
        .max(MAX_PRICE, { message: numberExceededMax })
    ])
    .refine((value): value is number => typeof value === 'number', {
      message: priceRequiredMessage
    })
    .transform((value) => value);
}

export function createTreatmentFormSchema(
  t: TFunction,
  getDuplicateContext?: UniqueNameDuplicateContext
) {
  const validationKey = 'treatments.addTreatmentDialog.validation';

  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, { message: t(`${validationKey}.nameRequired`) })
        .min(2, { message: t(`${validationKey}.nameMin`) })
        .max(MAX_NAME_LENGTH, { message: t(`${validationKey}.nameMax`) }),
      price: requiredFormPrice(t),
      color: z
        .string()
        .trim()
        .min(1, { message: t(`${validationKey}.colorRequired`) })
        .regex(HEX_COLOR_REGEX, {
          message: t(`${validationKey}.colorInvalid`)
        }),
      isActive: z.boolean(),
      sortOrder: z.number().default(0)
    })
    .superRefine(
      superRefineUniqueName(
        getDuplicateContext,
        t,
        `${validationKey}.nameDuplicate`
      )
    );
}

export type TreatmentFormSchema = z.infer<
  ReturnType<typeof createTreatmentFormSchema>
>;
export type TreatmentFormInputSchema = z.input<
  ReturnType<typeof createTreatmentFormSchema>
>;
