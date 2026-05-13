import { PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';

interface EditClinicNameDialogProps {
  clinic: ClinicSettingsHook;
}

export function EditClinicNameDialog(props: EditClinicNameDialogProps) {
  const { t } = useTranslation();
  const dialog = props.clinic.editNameDialog;
  const shouldAutoFocus = resolveAutoFocus(true);

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.handleClose}
      title={t('settings.clinic.editNameDialog.title')}
      icon={PencilSimpleIcon}
      cancelLabel={t('settings.clinic.editNameDialog.cancelButton')}
      confirmLabel={t('common.saveChanges')}
      confirmType="submit"
    >
      <DialogWrapperForm form={dialog.form} onSubmit={dialog.onSubmit}>
        <div className="grid gap-5 px-6">
          <FormField
            control={dialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('settings.clinic.editNameDialog.label')}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    autoFocus={shouldAutoFocus}
                    placeholder={t(
                      'settings.clinic.editNameDialog.placeholder'
                    )}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
