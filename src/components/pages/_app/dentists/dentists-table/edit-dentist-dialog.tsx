import { PencilSimpleIcon, TrashIcon, WarningIcon } from '@phosphor-icons/react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { UseEditDentistDialogHook } from '@/hooks/pages/_app/dentists/edit-dentist-dialog';
import { DENTIST_ROLES } from '@/schemas/pages/_app/dentists/edit-dentist-dialog';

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
      isLoading={editDentistDialog.isSubmitting || editDentistDialog.isLoadingMembers}
      hideFooter
      onEnterSubmit={editDentistDialog.onSubmit}
      isEnterDisabled={() => editDentistDialog.isSubmitting}
    >
      <Form
        form={editDentistDialog.form}
        onSubmit={editDentistDialog.onSubmit}
        className="space-y-0"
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 text-text-state-error hover:text-text-state-error hover:bg-background-state-error/10"
              onClick={editDentistDialog.openDeleteConfirm}
              disabled={editDentistDialog.isSubmitting}
            >
              <TrashIcon className="size-4" weight="regular" />
              {t('dentists.editDentistDialog.removeButton')}
            </Button>
          </div>
          <FormField
            control={editDentistDialog.form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('dentists.editDentistDialog.roleLabel')}</FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={editDentistDialog.isSubmitting}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t('dentists.editDentistDialog.rolePlaceholder')}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {DENTIST_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {t(`dentists.editDentistDialog.roles.${role}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
