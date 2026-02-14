import { BuildingsIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { LimitedButton } from '@/components/common/limited-button';
import { PhoneInput } from '@/components/common/phone-input';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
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
      onEnterSubmit={props.addBranchDialog.onSubmit}
      isEnterDisabled={() => props.addBranchDialog.isSubmitting}
    >
      <Form
        form={props.addBranchDialog.form}
        onSubmit={props.addBranchDialog.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={props.addBranchDialog.form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('branches.addBranchDialog.nameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    autoFocus={shouldAutoFocus}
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
                    placeholder={t(
                      'branches.addBranchDialog.addressPlaceholder'
                    )}
                    disabled={props.addBranchDialog.isSubmitting}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={props.addBranchDialog.isSubmitting}
          >
            {t('branches.addBranchDialog.cancelButton')}
          </DialogCancelButton>
          <LimitedButton
            type="submit"
            variant="primary"
            layout="dialogAction"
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
