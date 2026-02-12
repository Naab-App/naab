import type { TFunction } from 'i18next';
import z from 'zod';

import { createPhoneSchema } from '@/schemas/common/phone';

export function createAddBranchFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string({
        message: t('branches.addBranchDialog.validation.nameRequired')
      })
      .min(1, {
        message: t('branches.addBranchDialog.validation.nameRequired')
      })
      .min(2, { message: t('branches.addBranchDialog.validation.nameMin') })
      .max(100, { message: t('branches.addBranchDialog.validation.nameMax') }),
    phone: createPhoneSchema({
      invalidMessage: t('branches.addBranchDialog.validation.phoneInvalid')
    }),
    address: z
      .string()
      .max(200, {
        message: t('branches.addBranchDialog.validation.addressMax')
      })
      .optional(),
    isActive: z.boolean()
  });
}

export type AddBranchDialogFormSchema = z.infer<
  ReturnType<typeof createAddBranchFormSchema>
>;
