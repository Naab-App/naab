import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { RoleDescriptionNote } from './role-description-note';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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
      cancelLabel={t('staff.inviteMemberDialog.cancelButton')}
      confirmLabel={t('staff.inviteMemberDialog.inviteButton')}
      confirmType="submit"
      confirmDisabled={props.inviteMemberDialog.isSubmitting}
    >
      <DialogWrapperForm
        form={props.inviteMemberDialog.form}
        onSubmit={props.inviteMemberDialog.onSubmit}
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
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
