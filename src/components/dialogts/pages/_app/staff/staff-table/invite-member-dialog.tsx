import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LimitedButton } from '@/components/common/limited-button';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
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
  const selectedRole = props.inviteMemberDialog.form.watch('role');
  const shouldAutoFocus = canAutoFocus();
  const isLimitBlocked = props.inviteMemberDialog.isLimitReached;

  return (
    <DialogWrapper
      open={props.inviteMemberDialog.isOpen}
      onOpenChange={props.inviteMemberDialog.closeDialog}
      title={t('staff.inviteMemberDialog.title')}
      icon={EnvelopeSimpleIcon}
      isLoading={props.inviteMemberDialog.isSubmitting}
      cancelLabel={t('staff.inviteMemberDialog.cancelButton')}
      confirmType="submit"
      confirmDisabled={
        props.inviteMemberDialog.isSubmitting || isLimitBlocked
      }
      renderConfirmButton={({ formId, disabled }) => (
        <LimitedButton
          form={formId}
          type="submit"
          variant="primary"
          layout="dialogAction"
          disabled={disabled}
          disabledReason={
            isLimitBlocked
              ? props.inviteMemberDialog.teamMemberLimit.message
              : undefined
          }
          loading={props.inviteMemberDialog.isSubmitting}
        >
          {t('staff.inviteMemberDialog.inviteButton')}
        </LimitedButton>
      )}
    >
      <DialogWrapperForm
        form={props.inviteMemberDialog.form}
        onSubmit={props.inviteMemberDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={props.inviteMemberDialog.form.control}
            name="emailOrCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('staff.inviteMemberDialog.emailOrCodeLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    autoFocus={shouldAutoFocus}
                    placeholder={t(
                      'staff.inviteMemberDialog.emailOrCodePlaceholder'
                    )}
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
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('staff.inviteMemberDialog.roleLabel')}
                </FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={props.inviteMemberDialog.isSubmitting}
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
                        <SelectItem key={role} value={role}>
                          {t(`staff.roles.${role}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <RoleDescriptionNote role={selectedRole} />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
