import { EnvelopeSimpleIcon, InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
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
import { useBreakpoint } from '@/hooks/common';
import type { UseInviteMemberDialogHook } from '@/hooks/pages/_app/staff/invite-member-dialog';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';

interface RoleDescriptionNoteProps {
  role: StaffRole | undefined;
}

function RoleDescriptionNote(props: RoleDescriptionNoteProps) {
  const { t } = useTranslation();
  if (!props.role) return null;
  const description = t(
    `staff.inviteMemberDialog.roleDescriptions.${props.role}`
  );
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-primary/10 px-3.5 py-3 text-start">
      <InfoIcon
        className="size-4.5 shrink-0 text-primary mt-0.5"
        weight="fill"
      />
      <p className="text-sm text-primary leading-relaxed">{description}</p>
    </div>
  );
}

interface InviteMemberDialogProps {
  inviteMemberDialog: UseInviteMemberDialogHook;
}

export function InviteMemberDialog(props: InviteMemberDialogProps) {
  const { t } = useTranslation();
  const selectedRole = props.inviteMemberDialog.form.state.values.role;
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
      onEnterSubmit={() => props.inviteMemberDialog.form.handleSubmit()}
      isEnterDisabled={() => props.inviteMemberDialog.isSubmitting}
    >
      <Form
        form={props.inviteMemberDialog.form}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <props.inviteMemberDialog.form.Field name="emailOrCode">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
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
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.inviteMemberDialog.form.Field>
          <props.inviteMemberDialog.form.Field name="role">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('staff.inviteMemberDialog.roleLabel')}
                </FormLabel>
                <FormControl>
                  <Select
                    value={field.state.value}
                    onValueChange={(value: string) =>
                      field.handleChange(value as typeof field.state.value)
                    }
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
          </props.inviteMemberDialog.form.Field>
          <RoleDescriptionNote role={selectedRole} />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={props.inviteMemberDialog.isSubmitting}
          >
            {t('staff.inviteMemberDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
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
