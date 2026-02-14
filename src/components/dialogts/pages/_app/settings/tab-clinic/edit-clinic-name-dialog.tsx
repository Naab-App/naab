import { PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';

interface EditClinicNameDialogProps {
  clinic: ClinicSettingsHook;
}

export function EditClinicNameDialog(props: EditClinicNameDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const { clinic } = props;
  const dialog = useEditClinicNameDialog({
    isOpen: clinic.isEditingName,
    onClose: clinic.handleCloseEditName,
    currentName: clinic.clinicData.name
  });

  return (
    <DialogWrapper
      open={clinic.isEditingName}
      onOpenChange={(open) => !open && clinic.handleCloseEditName()}
      title={t('settings.clinic.editNameDialog.title')}
      icon={PencilSimpleIcon}
      isLoading={dialog.isLoading}
      showCloseButton={!dialog.isLoading}
      hideFooter
      onEnterSubmit={dialog.onSubmit}
      isEnterDisabled={() => dialog.isLoading}
    >
      <Form
        form={dialog.form}
        onSubmit={dialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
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
                    placeholder={t(
                      'settings.clinic.editNameDialog.placeholder'
                    )}
                    autoFocus={shouldAutoFocus}
                    disabled={dialog.isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton layout="dialogAction" disabled={dialog.isLoading}>
            {t('settings.clinic.editNameDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={dialog.isLoading}
          >
            {t('settings.clinic.editNameDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
