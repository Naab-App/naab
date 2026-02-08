import { UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';

interface EditNameDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
}

export function EditNameDialog(props: EditNameDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const editNameDialog = useEditNameDialog({
    currentName: props.currentName,
    isOpen: props.isOpen,
    onClose: props.onClose
  });

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={editNameDialog.handleClose}
      title={t('settings.editNameDialog.title')}
      icon={UserIcon}
      isLoading={editNameDialog.isSubmitting}
      hideFooter
      onEnterSubmit={editNameDialog.onSubmit}
      isEnterDisabled={() => editNameDialog.isSubmitting}
    >
      <Form
        form={editNameDialog.form}
        onSubmit={editNameDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={editNameDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>{t('settings.editNameDialog.nameLabel')}</FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('settings.editNameDialog.namePlaceholder')}
                    disabled={editNameDialog.isSubmitting}
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      editNameDialog.nameInputRef.current = element;
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={editNameDialog.isSubmitting}
          >
            {t('settings.editNameDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={editNameDialog.isSubmitting}
          >
            {t('settings.editNameDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
