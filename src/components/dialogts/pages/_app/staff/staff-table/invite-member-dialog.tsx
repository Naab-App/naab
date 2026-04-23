import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { LimitedButton } from '@/components/common/limited-button';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { RoleDescriptionNote } from '@/components/pages/_app/staff/staff-table/role-description-note';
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
import type { UseInviteMemberDialogHook } from '@/hooks/pages/_app/staff/invite-member-dialog';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface InviteMemberDialogProps {
  inviteMemberDialog: UseInviteMemberDialogHook;
}

export function InviteMemberDialog(props: InviteMemberDialogProps) {
  const { t } = useTranslation();
  const selectedRoleId = props.inviteMemberDialog.form.watch('roleId');
  const selectedRoleName =
    props.inviteMemberDialog.invitableRoles.find(
      (role) => role.id === selectedRoleId
    )?.name ?? null;
  const shouldAutoFocus = canAutoFocus();
  const isRoleSelectDisabled =
    props.inviteMemberDialog.isSubmitting ||
    props.inviteMemberDialog.isLoadingRoles ||
    props.inviteMemberDialog.invitableRoles.length === 0;

  return (
    <DialogWrapper
      open={props.inviteMemberDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.inviteMemberDialog.closeDialog();
        }
      }}
      title={t('staff.inviteMemberDialog.title')}
      icon={EnvelopeSimpleIcon}
      isLoading={props.inviteMemberDialog.isSubmitting}
      hideFooter
      onEnterSubmit={props.inviteMemberDialog.onSubmit}
      isEnterDisabled={() => props.inviteMemberDialog.isSubmitting}
    >
      <Form
        form={props.inviteMemberDialog.form}
        onSubmit={props.inviteMemberDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={props.inviteMemberDialog.form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('staff.inviteMemberDialog.emailLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoFocus={shouldAutoFocus}
                    placeholder={t('staff.inviteMemberDialog.emailPlaceholder')}
                    disabled={props.inviteMemberDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.inviteMemberDialog.form.control}
            name="roleId"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('staff.inviteMemberDialog.roleLabel')}
                </FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isRoleSelectDisabled}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={t(
                          'staff.inviteMemberDialog.rolePlaceholder'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {props.inviteMemberDialog.invitableRoles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.isSystem
                            ? t(`staff.roles.${role.name}`)
                            : role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <RoleDescriptionNote role={(selectedRoleName ?? '') as StaffRole} />
        </div>
        <DialogFooter>
          <DialogCancelButton
            layout="grow"
            disabled={props.inviteMemberDialog.isSubmitting}
          >
            {t('staff.inviteMemberDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            layout="grow"
            disabled={
              props.inviteMemberDialog.isSubmitting ||
              props.inviteMemberDialog.isLimitReached
            }
            disabledReason={
              props.inviteMemberDialog.isLimitReached
                ? props.inviteMemberDialog.teamMemberLimit.message
                : null
            }
            loading={props.inviteMemberDialog.isSubmitting}
          >
            {t('staff.inviteMemberDialog.inviteButton')}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
