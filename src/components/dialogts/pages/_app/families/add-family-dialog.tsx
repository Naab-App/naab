import { UsersFourIcon } from '@phosphor-icons/react';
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
      isLoading={dialog.isSubmitting}
      hideFooter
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
                  {t('families.dialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t('families.dialog.namePlaceholder')}
                    disabled={dialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={dialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={dialog.isSubmitting}
          >
            {t('common.save')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
