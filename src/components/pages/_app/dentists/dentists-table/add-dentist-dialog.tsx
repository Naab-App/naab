import { UserPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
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
import type { UseAddDentistDialogHook } from '@/hooks/pages/_app/dentists/add-dentist-dialog';

interface AddDentistDialogProps {
  addDentistDialog: UseAddDentistDialogHook;
}

export function AddDentistDialog(props: AddDentistDialogProps) {
  const { t } = useTranslation();
  const hasMembers = props.addDentistDialog.eligibleMembers.length > 0;
  return (
    <DialogWrapper
      open={props.addDentistDialog.isOpen}
      onOpenChange={props.addDentistDialog.closeDialog}
      title={t('dentists.addDentistDialog.title')}
      icon={UserPlusIcon}
      isLoading={
        props.addDentistDialog.isSubmitting ||
        props.addDentistDialog.isLoadingMembers
      }
      hideFooter
      onEnterSubmit={props.addDentistDialog.onSubmit}
      isEnterDisabled={() => props.addDentistDialog.isSubmitting || !hasMembers}
    >
      <Form
        form={props.addDentistDialog.form}
        onSubmit={props.addDentistDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6 text-center">
          <FormField
            control={props.addDentistDialog.form.control}
            name="memberId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('dentists.addDentistDialog.memberLabel')}
                </FormLabel>
                <FormControl>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={
                      props.addDentistDialog.isSubmitting || !hasMembers
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          hasMembers
                            ? t('dentists.addDentistDialog.memberPlaceholder')
                            : t('dentists.addDentistDialog.noMembersFound')
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {props.addDentistDialog.eligibleMembers.map((member) => (
                        <SelectItem
                          key={member.memberId}
                          value={member.memberId}
                        >
                          <div className="flex items-center gap-2">
                            <UserAvatar
                              name={member.user.name}
                              imageUrl={member.user.image}
                              size="xs"
                            />
                            <div className="flex flex-col items-start">
                              <span className="text-sm font-medium">
                                {member.user.name}
                              </span>
                              <span className="text-xs text-text-tertiary">
                                {member.user.email}
                              </span>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
              disabled={props.addDentistDialog.isSubmitting}
            >
              {t('dentists.addDentistDialog.cancelButton')}
            </Button>
          </DialogClose>
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={
              props.addDentistDialog.isSubmitting ||
              props.addDentistDialog.isLimitReached ||
              !hasMembers
            }
            disabledReason={
              props.addDentistDialog.isLimitReached
                ? props.addDentistDialog.dentistLimit.message
                : null
            }
            loading={props.addDentistDialog.isSubmitting}
            loadingProps={{ color: 'white' }}
          >
            {t('dentists.addDentistDialog.addButton')}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
