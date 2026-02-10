import { BuildingsIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form, PhoneInput } from '@/components/common';
import { LimitedButton } from '@/components/common/limited-button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common';
import type { UseAddBranchDialogHook } from '@/hooks/pages/_app/branches/add-branch-dialog';

interface AddBranchDialogProps {
  addBranchDialog: UseAddBranchDialogHook;
}

export function AddBranchDialog(props: AddBranchDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;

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
      onEnterSubmit={() => props.addBranchDialog.form.handleSubmit()}
      isEnterDisabled={() => props.addBranchDialog.isSubmitting}
    >
      <Form form={props.addBranchDialog.form} className="flex flex-col gap-y-6">
        <div className="grid gap-5 px-6">
          <props.addBranchDialog.form.Field name="name">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('branches.addBranchDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
                    placeholder={t('branches.addBranchDialog.namePlaceholder')}
                    disabled={props.addBranchDialog.isSubmitting}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addBranchDialog.form.Field>
          <props.addBranchDialog.form.Field name="phone">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>
                  {t('branches.addBranchDialog.phoneLabel')}
                </FormLabel>
                <FormControl>
                  <PhoneInput
                    placeholder={t('branches.addBranchDialog.phonePlaceholder')}
                    disabled={props.addBranchDialog.isSubmitting}
                    value={field.state.value}
                    onChange={field.handleChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addBranchDialog.form.Field>
          <props.addBranchDialog.form.Field name="address">
            {(field) => (
              <FormItem errors={field.state.meta.errors}>
                <FormLabel>
                  {t('branches.addBranchDialog.addressLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'branches.addBranchDialog.addressPlaceholder'
                    )}
                    disabled={props.addBranchDialog.isSubmitting}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.addBranchDialog.form.Field>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            className="min-w-18 flex-1"
            disabled={props.addBranchDialog.isSubmitting}
          >
            {t('branches.addBranchDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={
              props.addBranchDialog.isSubmitting ||
              props.addBranchDialog.isLimitReached
            }
            disabledReason={
              props.addBranchDialog.isLimitReached
                ? props.addBranchDialog.branchLimit.message
                : null
            }
          >
            {saveButtonLabel}
          </LimitedButton>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
