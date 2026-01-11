import { BuildingsIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form, PhoneInput } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { UseAddBranchDialogHook } from '@/hooks/pages/_app/branches/add-branch-dialog';

interface AddBranchDialogProps {
  addBranchDialog: UseAddBranchDialogHook;
}

export function AddBranchDialog(props: AddBranchDialogProps) {
  const { t } = useTranslation();

  const dialogTitle = props.addBranchDialog.isEditMode
    ? t('branches.addBranchDialog.editTitle')
    : t('branches.addBranchDialog.title');

  const dialogIcon = props.addBranchDialog.isEditMode
    ? PencilSimpleIcon
    : BuildingsIcon;

  const saveButtonLabel = props.addBranchDialog.isEditMode
    ? t('branches.addBranchDialog.updateButton')
    : t('branches.addBranchDialog.saveButton');

  return (
    <DialogWrapper
      open={props.addBranchDialog.isOpen}
      onOpenChange={props.addBranchDialog.closeDialog}
      title={dialogTitle}
      icon={dialogIcon}
      isLoading={props.addBranchDialog.isSubmitting}
      hideFooter
      onEnterSubmit={props.addBranchDialog.onSubmit}
      isEnterDisabled={() => props.addBranchDialog.isSubmitting}
    >
      <Form
        form={props.addBranchDialog.form}
        onSubmit={props.addBranchDialog.onSubmit}
        className="space-y-0"
      >
        <div className="grid gap-4 px-6 text-center">
          <FormField
            control={props.addBranchDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('branches.addBranchDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus
                    placeholder={t('branches.addBranchDialog.namePlaceholder')}
                    disabled={props.addBranchDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.addBranchDialog.form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('branches.addBranchDialog.phoneLabel')}
                </FormLabel>
                <FormControl>
                  <PhoneInput
                    placeholder={t('branches.addBranchDialog.phonePlaceholder')}
                    disabled={props.addBranchDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.addBranchDialog.form.control}
            name="address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('branches.addBranchDialog.addressLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('branches.addBranchDialog.addressPlaceholder')}
                    disabled={props.addBranchDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {props.addBranchDialog.isEditMode && (
            <div className="flex items-center gap-6 pt-2">
              <FormField
                control={props.addBranchDialog.form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={props.addBranchDialog.isSubmitting}
                      />
                    </FormControl>
                    <FormLabel className="text-sm font-normal cursor-pointer">
                      {t('branches.addBranchDialog.isActiveLabel')}
                    </FormLabel>
                  </FormItem>
                )}
              />
            </div>
          )}
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1"
              disabled={props.addBranchDialog.isSubmitting}
            >
              {t('branches.addBranchDialog.cancelButton')}
            </Button>
          </DialogClose>
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={props.addBranchDialog.isSubmitting || props.addBranchDialog.isLimitReached}
            disabledReason={props.addBranchDialog.isLimitReached ? props.addBranchDialog.branchLimit.message : null}
          >
            {saveButtonLabel}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
