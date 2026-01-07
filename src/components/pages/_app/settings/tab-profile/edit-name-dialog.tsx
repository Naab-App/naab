import { useEffect, useRef } from 'react';

import { UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';

interface EditNameDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
}

interface EditNameDialogComponentProps {
  props: EditNameDialogProps;
}

export function EditNameDialog(props: EditNameDialogComponentProps) {
  const dialogProps = props.props;
  const { t } = useTranslation();
  const nameRef = useRef<HTMLInputElement | null>(null);

  const editNameDialog = useEditNameDialog({
    currentName: dialogProps.currentName,
    isOpen: dialogProps.isOpen,
    onClose: dialogProps.onClose
  });

  useEffect(() => {
    if (!dialogProps.isOpen) {
      return;
    }

    const input = nameRef.current;
    if (!input) {
      return;
    }

    const valueLength = input.value.length;
    input.focus();
    input.setSelectionRange(valueLength, valueLength);
  }, [dialogProps.isOpen, dialogProps.currentName]);

  return (
    <DialogWrapper
      open={dialogProps.isOpen}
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
        className="space-y-0"
      >
        <div className="grid gap-5 px-6 py-6">
          <FormField
            control={editNameDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('settings.editNameDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t('settings.editNameDialog.namePlaceholder')}
                    disabled={editNameDialog.isSubmitting}
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      nameRef.current = element;
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1"
              disabled={editNameDialog.isSubmitting}
            >
              {t('settings.editNameDialog.cancelButton')}
            </Button>
          </DialogClose>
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
