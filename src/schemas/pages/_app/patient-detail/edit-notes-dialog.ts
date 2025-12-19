import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  notes: z
    .string()
    .max(500, {
      message: i18n.t('patientDetail.editNotesDialog.validation.notesMax')
    })
    .refine((val) => val.length === 0 || val.length >= 5, {
      message: i18n.t('patientDetail.editNotesDialog.validation.notesMin')
    })
});

export type EditNotesDialogFormSchema = z.infer<typeof formSchema>;
