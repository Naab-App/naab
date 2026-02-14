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
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { UseInviteMemberDialogHook } from '@/hooks/pages/_app/staff/invite-member-dialog';

interface InviteMemberDialogProps {
  inviteMemberDialog: UseInviteMemberDialogHook;
}

export function InviteMemberDialog(props: InviteMemberDialogProps) {
  const { t } = useTranslation();
  const selectedRole = props.inviteMemberDialog.form.watch('role');
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;

  return (
    <DialogWrapper
      open={props.inviteMemberDialog.isOpen}
      onOpenChange={props.inviteMemberDialog.closeDialog}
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
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={props.inviteMemberDialog.isSubmitting}
          >
            {t('staff.inviteMemberDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            layout="dialogAction"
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
