import { createPhoneSchema } from '@/schemas/common/phone';
import {
  type UniqueNameDuplicateContext,
  superRefineUniqueName
} from '@/schemas/common/unique-name-refine';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createAddBranchFormSchema(
  t: TFunction,
  getDuplicateContext?: UniqueNameDuplicateContext
) {
  return z
    .object({
      name: z
        .string({
          message: t('branches.addBranchDialog.validation.nameRequired')
        })
        .trim()
        .min(1, {
          message: t('branches.addBranchDialog.validation.nameRequired')
        })
        .min(2, { message: t('branches.addBranchDialog.validation.nameMin') })
        .max(100, {
          message: t('branches.addBranchDialog.validation.nameMax')
        }),
      phone: createPhoneSchema({
        invalidMessage: t('branches.addBranchDialog.validation.phoneInvalid')
      }),
      address: z
        .string()
        .max(200, {
          message: t('branches.addBranchDialog.validation.addressMax')
        })
        .optional()
    })
    .superRefine(
      superRefineUniqueName(
        getDuplicateContext,
        t,
        'branches.addBranchDialog.validation.nameDuplicate'
      )
    );
}

export type AddBranchDialogFormSchema = z.infer<
  ReturnType<typeof createAddBranchFormSchema>
>;
