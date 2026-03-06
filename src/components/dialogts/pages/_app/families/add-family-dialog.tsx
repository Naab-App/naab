import { UsersFourIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { DialogFooter, useDialog } from '@/components/dialogts/ui/dialog';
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

function AddFamilyDialogContent(props: AddFamilyDialogProps) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const dialog = props.familyDialog;

  return (
    <Form
      form={dialog.form}
      onSubmit={dialog.onSubmit}
      className="flex flex-col gap-y-6"
    >
      <div className={isMobile ? undefined : 'grid gap-5 px-6'}>
        <FormField
          control={dialog.form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input
                  autoComplete="off"
                  autoFocus
                  {...(isMobile
                    ? { size: '3xl' as const, variant: 'ghost' as const }
                    : {})}
                  placeholder={t('families.dialog.namePlaceholder')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <Button type="submit" variant="primary" layout="dialogAction">
          {dialog.isEditMode ? t('common.saveChanges') : t('common.create')}
        </Button>
      </DialogFooter>
    </Form>
  );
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
      <AddFamilyDialogContent familyDialog={dialog} />
    </DialogWrapper>
  );
}
