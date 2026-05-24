import type { TFunction } from 'i18next';
import z from 'zod';

const EDIT_NOTES = {
  MIN_LENGTH: 5,
  MAX_LENGTH: 500
} as const;

export function createEditNotesFormSchema(t: TFunction) {
  return z.object({
    notes: z
      .string()
      .trim()
      .max(EDIT_NOTES.MAX_LENGTH, {
        message: t('patientDetail.editNotesDialog.validation.notesMax')
      })
      .refine(
        (value) =>
          value.length === 0 || value.length >= EDIT_NOTES.MIN_LENGTH,
        {
          message: t('patientDetail.editNotesDialog.validation.notesMin')
        }
      )
  });
}

export type EditNotesDialogFormSchema = z.infer<
  ReturnType<typeof createEditNotesFormSchema>
>;
