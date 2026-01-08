import z from 'zod';

import type { TFunction } from 'i18next';

export const DENTIST_ROLES = ['owner', 'admin', 'member'] as const;
export type DentistRole = (typeof DENTIST_ROLES)[number];

export function createEditDentistFormSchema(t: TFunction) {
  return z.object({
    role: z.enum(DENTIST_ROLES, {
      message: t('dentists.editDentistDialog.validation.roleRequired')
    }),
    specialization: z
      .string()
      .max(255, {
        message: t('dentists.editDentistDialog.validation.specializationMax')
      })
      .optional()
  });
}

export type EditDentistDialogFormSchema = z.infer<
  ReturnType<typeof createEditDentistFormSchema>
>;
