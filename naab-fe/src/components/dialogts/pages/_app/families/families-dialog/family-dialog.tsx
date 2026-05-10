import { UsersFourIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogFooter,
  DialogWrapper,
  DialogWrapperForm,
  useDialogWrapperFormId
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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

interface FamilyDialogProps {
  familyDialog: FamiliesHook['familyDialog'];
}

function FamilyDialogContent(props: FamilyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.familyDialog;

  return (
    <DialogWrapperForm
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
              <FormLabel required>{t('families.dialog.nameLabel')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  autoFocus
                  placeholder={t('families.dialog.namePlaceholder')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </DialogWrapperForm>
  );
}

function FamilyDialogFooter(props: FamilyDialogProps) {
  const { t } = useTranslation();
  const dialogWrapperFormId = useDialogWrapperFormId();
  const dialog = props.familyDialog;

  return (
    <DialogFooter>
      <Button
        type="submit"
        variant="primary"
        size="lgTall"
        layout="grow"
        form={dialogWrapperFormId}
      >
        {dialog.isEditMode ? t('common.saveChanges') : t('common.create')}
      </Button>
    </DialogFooter>
  );
}

export function FamilyDialog(props: FamilyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.familyDialog;

  const title = dialog.isEditMode
    ? t('families.dialog.editTitle')
    : t('families.dialog.createTitle');

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          dialog.closeDialog();
        }
      }}
      title={title}
      icon={UsersFourIcon}
      footer={<FamilyDialogFooter familyDialog={dialog} />}
    >
      <FamilyDialogContent familyDialog={dialog} />
    </DialogWrapper>
  );
}
