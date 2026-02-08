import {
  PencilSimpleIcon,
  PercentIcon,
  WarningIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  DeleteConfirmationDialog,
  DialogWrapper,
  Form,
  TruncateText
} from '@/components/common';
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
import type { UseEditDentistDialogHook } from '@/hooks/pages/_app/dentists/edit-dentist-dialog';

interface EditDentistDialogProps {
  editDentistDialog: UseEditDentistDialogHook;
}

export function EditDentistDialog(props: EditDentistDialogProps) {
  const { t } = useTranslation();
  const editDentistDialog = props.editDentistDialog;

  if (editDentistDialog.showDeleteConfirm) {
    return (
      <DeleteConfirmationDialog
        open={editDentistDialog.isOpen}
        onOpenChange={editDentistDialog.closeDialog}
        title={t('dentists.editDentistDialog.deleteConfirmTitle')}
        description={t('dentists.editDentistDialog.deleteConfirmDescription', {
          name: editDentistDialog.selectedDentist?.name
        })}
        icon={WarningIcon}
        isLoading={editDentistDialog.isSubmitting}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('dentists.editDentistDialog.deleteButton')}
        confirmVariant="destructive"
        onConfirm={editDentistDialog.handleDelete}
        confirmDisabled={editDentistDialog.isSubmitting}
      >
        <div className="px-6 py-4">
          <p className="text-sm text-text-secondary">
            {t('dentists.editDentistDialog.deleteWarning')}
          </p>
        </div>
      </DeleteConfirmationDialog>
    );
  }

  return (
    <DialogWrapper
      open={editDentistDialog.isOpen}
      onOpenChange={editDentistDialog.closeDialog}
      title={t('dentists.editDentistDialog.title')}
      icon={PencilSimpleIcon}
      isLoading={editDentistDialog.isSubmitting}
      hideFooter
      onEnterSubmit={editDentistDialog.onSubmit}
      isEnterDisabled={() => editDentistDialog.isSubmitting}
    >
      <Form
        form={editDentistDialog.form}
        onSubmit={editDentistDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <div className="flex items-center gap-3 p-3 bg-background-surface rounded-lg border border-border-subtle">
            <div className="flex-1 min-w-0">
              <TruncateText
                as="p"
                className="font-medium text-text-primary"
              >
                {editDentistDialog.selectedDentist?.name}
              </TruncateText>
              <TruncateText
                as="p"
                className="text-sm text-text-secondary"
              >
                {editDentistDialog.selectedDentist?.email}
              </TruncateText>
            </div>
          </div>
          <FormField
            control={editDentistDialog.form.control}
            name="commissionRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.editDentistDialog.commissionRateLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    max={100}
                    placeholder="0"
                    disabled={editDentistDialog.isSubmitting}
                    suffixIcon={<PercentIcon weight="bold" className="size-4" />}
                    {...field}
                    value={field.value ?? ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      field.onChange(value === '' ? null : parseFloat(value));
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
            disabled={editDentistDialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={editDentistDialog.isSubmitting}
          >
            {t('dentists.editDentistDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
