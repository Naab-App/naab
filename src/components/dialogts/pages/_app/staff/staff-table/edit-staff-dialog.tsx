import { EDITABLE_STAFF_ROLES } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  PencilSimpleIcon,
  TrashIcon,
  WarningIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { UseEditStaffDialogHook } from '@/hooks/pages/_app/staff/edit-staff-dialog';

interface EditStaffDialogProps {
  editStaffDialog: UseEditStaffDialogHook;
}

export function EditStaffDialog(props: EditStaffDialogProps) {
  const { t } = useTranslation();
  const editStaffDialog = props.editStaffDialog;

  if (editStaffDialog.showRemoveDentistConfirm) {
    return (
      <DeleteConfirmationDialog
        open={editStaffDialog.isOpen}
        onOpenChange={editStaffDialog.closeDialog}
        title={t('staff.editStaffDialog.removeDentistConfirmTitle')}
        description={t(
          'staff.editStaffDialog.removeDentistConfirmDescription',
          {
            name: editStaffDialog.selectedStaff?.name
          }
        )}
        icon={WarningIcon}
        isLoading={editStaffDialog.isSubmitting}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('staff.editStaffDialog.removeDentistButton')}
        confirmVariant="destructive"
        onConfirm={editStaffDialog.handleRemoveFromDentists}
        confirmDisabled={editStaffDialog.isSubmitting}
      >
        <div className="px-6">
          <p className="text-sm text-text-secondary">
            {t('staff.editStaffDialog.removeDentistWarning')}
          </p>
        </div>
      </DeleteConfirmationDialog>
    );
  }

  if (editStaffDialog.showRemoveConfirm) {
    return (
      <DeleteConfirmationDialog
        open={editStaffDialog.isOpen}
        onOpenChange={editStaffDialog.closeDialog}
        title={t('staff.editStaffDialog.removeConfirmTitle')}
        description={t('staff.editStaffDialog.removeConfirmDescription', {
          name: editStaffDialog.selectedStaff?.name
        })}
        icon={WarningIcon}
        isLoading={editStaffDialog.isSubmitting}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('staff.editStaffDialog.removeButton')}
        confirmVariant="destructive"
        onConfirm={editStaffDialog.handleRemove}
        confirmDisabled={editStaffDialog.isSubmitting}
      >
        <div className="px-6 py-4">
          <p className="text-sm text-text-secondary">
            {t('staff.editStaffDialog.removeWarning')}
          </p>
        </div>
      </DeleteConfirmationDialog>
    );
  }

  const isOwner = editStaffDialog.selectedStaff?.currentRole === 'owner';

  return (
    <DialogWrapper
      open={editStaffDialog.isOpen}
      onOpenChange={editStaffDialog.closeDialog}
      title={t('staff.editStaffDialog.title')}
      icon={PencilSimpleIcon}
      isLoading={editStaffDialog.isSubmitting}
      hideFooter
      onEnterSubmit={editStaffDialog.onSubmit}
      isEnterDisabled={() => editStaffDialog.isSubmitting}
    >
      <Form
        form={editStaffDialog.form}
        onSubmit={editStaffDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <div className="flex items-center gap-3 p-3 bg-background-surface rounded-lg border border-border-subtle">
            <UserAvatar
              name={editStaffDialog.selectedStaff?.name ?? ''}
              imageUrl={editStaffDialog.selectedStaff?.image}
              size="md"
            />
            <div className="flex-1 min-w-0">
              <TruncateText as="p" className="font-medium text-text-primary">
                {editStaffDialog.selectedStaff?.name}
              </TruncateText>
              <TruncateText as="p" className="text-sm text-text-secondary">
                {editStaffDialog.selectedStaff?.email}
              </TruncateText>
            </div>
            {!editStaffDialog.isCurrentUserSelected && !isOwner && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-text-state-error hover:text-text-state-error hover:bg-background-state-error/10"
                onClick={editStaffDialog.openRemoveConfirm}
                disabled={editStaffDialog.isSubmitting}
              >
                <TrashIcon className="size-4" weight="regular" />
                {t('staff.editStaffDialog.removeButton')}
              </Button>
            )}
          </div>
          <FormField
            control={editStaffDialog.form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('staff.editStaffDialog.roleLabel')}
                </FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={
                      editStaffDialog.isSubmitting ||
                      editStaffDialog.isCurrentUserSelected ||
                      isOwner
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t('staff.editStaffDialog.rolePlaceholder')}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {EDITABLE_STAFF_ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {t(`staff.editStaffDialog.roles.${role}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {editStaffDialog.isCurrentUserSelected && (
            <p className="text-sm text-text-tertiary">
              {t('staff.editStaffDialog.cannotEditOwnRole')}
            </p>
          )}
          {isOwner && !editStaffDialog.isCurrentUserSelected && (
            <p className="text-sm text-text-tertiary">
              {t('staff.editStaffDialog.cannotEditOwnerRole')}
            </p>
          )}
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={editStaffDialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={
              editStaffDialog.isSubmitting ||
              editStaffDialog.isCurrentUserSelected
            }
          >
            {t('staff.editStaffDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
