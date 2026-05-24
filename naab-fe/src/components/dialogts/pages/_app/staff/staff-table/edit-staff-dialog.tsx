import { EDITABLE_STAFF_ROLES } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  PencilSimpleIcon,
  PercentIcon,
  TrashIcon,
  WarningIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
import type { UseEditStaffDialogHook } from '@/hooks/pages/_app/staff/edit-staff-dialog';

interface EditStaffDialogProps {
  editStaffDialog: UseEditStaffDialogHook;
}

export function EditStaffDialog(props: EditStaffDialogProps) {
  const { t } = useTranslation();
  const editStaffDialog = props.editStaffDialog;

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
        cancelLabel={t('common.cancel')}
        confirmLabel={t('staff.editStaffDialog.removeButton')}
        confirmVariant="destructive"
        onConfirm={editStaffDialog.handleRemove}
      />
    );
  }

  const isOwner = editStaffDialog.selectedStaff?.currentRole === 'owner';

  return (
    <DialogWrapper
      open={editStaffDialog.isOpen}
      onOpenChange={editStaffDialog.closeDialog}
      title={t('staff.editStaffDialog.title')}
      icon={PencilSimpleIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      confirmType="submit"
      confirmDisabled={editStaffDialog.isCurrentUserSelected}
    >
      <DialogWrapperForm
        form={editStaffDialog.form}
        onSubmit={editStaffDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
          <div className="flex items-center gap-3 p-3 bg-background-surface rounded-lg border border-border-subtle">
            <UserAvatar
              name={editStaffDialog.selectedStaff?.name ?? ''}
              imageUrl={editStaffDialog.selectedStaff?.image}
              color={editStaffDialog.dentistColor}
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
            {editStaffDialog.canRemoveSelectedStaff && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0 text-text-state-error hover:text-text-state-error hover:bg-background-state-error/10"
                onClick={editStaffDialog.openRemoveConfirm}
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
                    disabled={editStaffDialog.isCurrentUserSelected || isOwner}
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
          {editStaffDialog.selectedDentist && (
            <FormField
              control={editStaffDialog.form.control}
              name="commissionRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel
                    hint={t('staff.editStaffDialog.commissionRateHint')}
                  >
                    {t('staff.editStaffDialog.commissionRateLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      max={100}
                      placeholder="0"
                      suffixIcon={
                        <PercentIcon weight="bold" className="size-4" />
                      }
                      {...field}
                      value={field.value ?? ''}
                      onChange={(event) => {
                        const value = event.target.value;
                        field.onChange(
                          value === '' ? null : parseFloat(value)
                        );
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
