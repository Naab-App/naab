import { EDITABLE_STAFF_ROLES } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  FirstAidKitIcon,
  PencilSimpleIcon,
  TrashIcon,
  WarningIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { UseEditStaffDialogHook } from '@/hooks/pages/_app/staff/edit-staff-dialog';

interface EditStaffDialogProps {
  editStaffDialog: UseEditStaffDialogHook;
}

export function EditStaffDialog(props: EditStaffDialogProps) {
  const { t } = useTranslation();
  const editStaffDialog = props.editStaffDialog;

  if (editStaffDialog.showRemoveDentistConfirm) {
    return (
      <DialogWrapper
        open={editStaffDialog.isOpen}
        onOpenChange={editStaffDialog.closeDialog}
        title={t('staff.editStaffDialog.removeDentistConfirmTitle')}
        description={t('staff.editStaffDialog.removeDentistConfirmDescription', {
          name: editStaffDialog.selectedStaff?.name
        })}
        icon={WarningIcon}
        isLoading={editStaffDialog.isSubmitting}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('staff.editStaffDialog.removeDentistButton')}
        confirmVariant="destructive"
        onConfirm={editStaffDialog.handleRemoveFromDentists}
        onCancel={editStaffDialog.closeRemoveDentistConfirm}
        confirmDisabled={editStaffDialog.isSubmitting}
      >
        <div className="px-6">
          <p className="text-sm text-text-secondary">
            {t('staff.editStaffDialog.removeDentistWarning')}
          </p>
        </div>
      </DialogWrapper>
    );
  }

  if (editStaffDialog.showRemoveConfirm) {
    return (
      <DialogWrapper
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
      </DialogWrapper>
    );
  }

  const isOwner = editStaffDialog.selectedStaff?.currentRole === 'owner';
  const showDentistToggle = editStaffDialog.selectedStaff?.currentRole !== 'dentist';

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
              <p className="font-medium text-text-primary truncate">
                {editStaffDialog.selectedStaff?.name}
              </p>
              <p className="text-sm text-text-secondary truncate">
                {editStaffDialog.selectedStaff?.email}
              </p>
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
                <FormLabel>{t('staff.editStaffDialog.roleLabel')}</FormLabel>
                <div className="flex items-center gap-2">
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
                  {showDentistToggle && (
                    <DentistToggleButton editStaffDialog={editStaffDialog} />
                  )}
                </div>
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
            className="min-w-18 flex-1"
            disabled={editStaffDialog.isSubmitting}
          >
            {t('common.cancel')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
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

interface DentistToggleButtonProps {
  editStaffDialog: UseEditStaffDialogHook;
}

function DentistToggleButton(props: DentistToggleButtonProps) {
  const { t } = useTranslation();
  const isDentist = props.editStaffDialog.isDentist;
  const isDisabled =
    !props.editStaffDialog.canToggleDentist || props.editStaffDialog.isSubmitting;

  const tooltipContent = props.editStaffDialog.dentistToggleDisabledReason
    ? props.editStaffDialog.dentistToggleDisabledReason
    : isDentist
      ? t('staff.editStaffDialog.removeFromDentists')
      : t('staff.editStaffDialog.addAsDentist');

  const handleClick = () => {
    if (isDentist) {
      props.editStaffDialog.openRemoveDentistConfirm();
    } else {
      props.editStaffDialog.handleAddAsDentist();
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={isDentist ? 'secondary' : 'outline'}
          size="icon"
          className={
            isDentist
              ? 'shrink-0 bg-background-state-success/10 text-text-state-success hover:bg-background-state-success/20 border-border-state-success/30'
              : 'shrink-0'
          }
          onClick={handleClick}
          disabled={isDisabled}
        >
          <FirstAidKitIcon
            className="size-4"
            weight={isDentist ? 'fill' : 'regular'}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltipContent}</TooltipContent>
    </Tooltip>
  );
}
