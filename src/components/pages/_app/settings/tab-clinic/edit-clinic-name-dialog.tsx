import { PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';

interface EditClinicNameDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
}

export function EditClinicNameDialog(props: EditClinicNameDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const dialog = useEditClinicNameDialog({
    isOpen: props.isOpen,
    onClose: props.onClose,
    currentName: props.currentName
  });
  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={(open) => !open && props.onClose()}
      title={t('settings.clinic.editNameDialog.title')}
      icon={PencilSimpleIcon}
      isLoading={dialog.isLoading}
      showCloseButton={!dialog.isLoading}
      hideFooter
      onEnterSubmit={() => dialog.form.handleSubmit()}
      isEnterDisabled={() => dialog.isLoading}
    >
      <Form form={dialog.form} className="flex flex-col gap-y-6">
        <div className="grid gap-5 px-6">
          <dialog.form.Field name="name">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('settings.clinic.editNameDialog.label')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'settings.clinic.editNameDialog.placeholder'
                    )}
                    autoFocus={shouldAutoFocus}
                    disabled={dialog.isLoading}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </dialog.form.Field>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={dialog.isLoading}
          >
            {t('settings.clinic.editNameDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={dialog.isLoading}
          >
            {t('settings.clinic.editNameDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
