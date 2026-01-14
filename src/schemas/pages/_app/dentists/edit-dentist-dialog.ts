import z from 'zod';

import type { TFunction } from 'i18next';

export function createEditDentistFormSchema(t: TFunction) {
  return z.object({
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
