import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  name: z
    .string()
    .min(2, {
      message: i18n.t('settings.editNameDialog.validation.nameMin')
    })
    .max(100, {
      message: i18n.t('settings.editNameDialog.validation.nameMax')
    })
});

export type EditNameDialogFormSchema = z.infer<typeof formSchema>;
