import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { EnvelopeSimpleIcon, InfoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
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
import type { UseInviteMemberDialogHook } from '@/hooks/pages/_app/staff/invite-member-dialog';

interface RoleDescriptionNoteProps {
  role: StaffRole | undefined;
}

function RoleDescriptionNote({ role }: RoleDescriptionNoteProps) {
  const { t } = useTranslation();
  if (!role) return null;
  const description = t(`staff.inviteMemberDialog.roleDescriptions.${role}`);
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
  const selectedRole = props.inviteMemberDialog.form.watch('role');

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
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={props.inviteMemberDialog.form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('staff.inviteMemberDialog.emailLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoFocus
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
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('staff.inviteMemberDialog.roleLabel')}</FormLabel>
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
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1"
              disabled={props.inviteMemberDialog.isSubmitting}
            >
              {t('staff.inviteMemberDialog.cancelButton')}
            </Button>
          </DialogClose>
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
            loadingProps={{ color: 'white' }}
          >
            {t('staff.inviteMemberDialog.inviteButton')}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
