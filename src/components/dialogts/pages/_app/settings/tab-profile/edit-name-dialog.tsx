import { UserIcon } from '@phosphor-icons/react';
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
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface EditNameDialogProps {
  profile: ProfileHook;
}

export function EditNameDialog(props: EditNameDialogProps) {
  const { t } = useTranslation();
  const shouldAutoFocus = canAutoFocus();
  const editNameDialog = props.profile.editNameDialog;

  return (
    <DialogWrapper
      open={editNameDialog.isOpen}
      onOpenChange={editNameDialog.handleClose}
      title={t('settings.editNameDialog.title')}
      icon={UserIcon}
      cancelLabel={t('settings.editNameDialog.cancelButton')}
      confirmLabel={t('common.saveChanges')}
      confirmType="submit"
    >
      <DialogWrapperForm
        form={editNameDialog.form}
        onSubmit={editNameDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={editNameDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('settings.editNameDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('settings.editNameDialog.namePlaceholder')}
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
