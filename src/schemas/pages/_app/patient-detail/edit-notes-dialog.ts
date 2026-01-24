import z from 'zod';

import type { TFunction } from 'i18next';

export function createEditNotesFormSchema(t: TFunction) {
  return z.object({
    notes: z
      .string()
      .max(500, {
        message: t('patientDetail.editNotesDialog.validation.notesMax')
      })
      .refine((val) => val.length === 0 || val.length >= 5, {
        message: t('patientDetail.editNotesDialog.validation.notesMin')
      })
  });
}

export type EditNotesDialogFormSchema = z.infer<ReturnType<typeof createEditNotesFormSchema>>;
