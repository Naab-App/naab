import { PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';

interface EditClinicNameDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
}

export function EditClinicNameDialog(props: EditClinicNameDialogProps) {
  const { t } = useTranslation();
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
      cancelLabel={t('settings.clinic.editNameDialog.cancelButton')}
      confirmLabel={t('settings.clinic.editNameDialog.saveButton')}
      onCancel={props.onClose}
      onConfirm={dialog.onSubmit}
    >
      <Form form={dialog.form} onSubmit={dialog.onSubmit} className='px-6'>
        <FormField
          control={dialog.form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('settings.clinic.editNameDialog.label')}</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder={t('settings.clinic.editNameDialog.placeholder')}
                  autoFocus
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </DialogWrapper>
  );
}
