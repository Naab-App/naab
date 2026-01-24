import {
  PencilSimpleIcon,
  TrashIcon,
  WarningIcon
} from '@phosphor-icons/react';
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
import type { UseEditDentistDialogHook } from '@/hooks/pages/_app/dentists/edit-dentist-dialog';

interface EditDentistDialogProps {
  editDentistDialog: UseEditDentistDialogHook;
}

export function EditDentistDialog(props: EditDentistDialogProps) {
  const { t } = useTranslation();
  const editDentistDialog = props.editDentistDialog;

  if (editDentistDialog.showDeleteConfirm) {
    return (
      <DialogWrapper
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
      </DialogWrapper>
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
              <p className="font-medium text-text-primary truncate">
                {editDentistDialog.selectedDentist?.name}
              </p>
              <p className="text-sm text-text-secondary truncate">
                {editDentistDialog.selectedDentist?.email}
              </p>
            </div>
          </div>
          <FormField
            control={editDentistDialog.form.control}
            name="specialization"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.editDentistDialog.specializationLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'dentists.editDentistDialog.specializationPlaceholder'
                    )}
                    disabled={editDentistDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={editDentistDialog.form.control}
            name="commissionRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.editDentistDialog.commissionRateLabel')}
                </FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      placeholder="100"
                      disabled={editDentistDialog.isSubmitting}
                      className="pe-8"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                    <span className="absolute end-3 top-1/2 -translate-y-1/2 text-text-secondary">
                      %
                    </span>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1"
              disabled={editDentistDialog.isSubmitting}
            >
              {t('common.cancel')}
            </Button>
          </DialogClose>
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
