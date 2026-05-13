import { createPhoneSchema } from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

export type BranchFormDuplicateContext = () => {
  existingBranches: { id: string; name: string }[];
  editingBranchId: string | null;
};

export function createAddBranchFormSchema(
  t: TFunction,
  getDuplicateContext?: BranchFormDuplicateContext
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
        .optional(),
      isActive: z.boolean()
    })
    .superRefine((data, ctx) => {
      if (!getDuplicateContext) return;

      const { existingBranches, editingBranchId } = getDuplicateContext();
      const normalized = data.name.trim().toLowerCase();
      const duplicate = existingBranches.some(
        (branch) =>
          branch.id !== editingBranchId &&
          branch.name.trim().toLowerCase() === normalized
      );

      if (duplicate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('branches.addBranchDialog.validation.nameDuplicate'),
          path: ['name']
        });
      }
    });
}

export type AddBranchDialogFormSchema = z.infer<
  ReturnType<typeof createAddBranchFormSchema>
>;
