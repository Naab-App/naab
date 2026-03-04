import { UsersFourIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { FamiliesHook } from '@/hooks/pages/_app/families';

interface AddFamilyDialogProps {
  familyDialog: FamiliesHook['familyDialog'];
}

export function AddFamilyDialog(props: AddFamilyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.familyDialog;

  const title = dialog.isEditMode
    ? t('families.dialog.editTitle')
    : t('families.dialog.createTitle');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.closeDialog}
      title={title}
      icon={UsersFourIcon}
      hideFooter
    >
      <Form
        form={dialog.form}
        onSubmit={dialog.onSubmit}
        className="flex flex-col gap-y-4"
      >
        <div className="grid gap-3 px-6">
          <FormField
            control={dialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input
                    autoComplete="off"
                    autoFocus
                    size="3xl"
                    variant="ghost"
                    placeholder={t('families.dialog.namePlaceholder')}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="px-6 pb-6">
          <Button type="submit" variant="primary" className="w-full">
            {dialog.isEditMode ? t('common.saveChanges') : t('common.create')}
          </Button>
        </div>
      </Form>
    </DialogWrapper>
  );
}
