import { BuildingsIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LimitedButton } from '@/components/common/limited-button';
import { PhoneInput } from '@/components/common/phone-input';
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
import type { UseAddBranchDialogHook } from '@/hooks/pages/_app/branches/add-branch-dialog';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface AddBranchDialogProps {
  addBranchDialog: UseAddBranchDialogHook;
}

export function AddBranchDialog(props: AddBranchDialogProps) {
  const { t } = useTranslation();
  const shouldAutoFocus = canAutoFocus();

  const dialogTitle = props.addBranchDialog.isEditMode
    ? t('branches.addBranchDialog.editTitle')
    : t('branches.addBranchDialog.title');

  const dialogIcon = props.addBranchDialog.isEditMode
    ? PencilSimpleIcon
    : BuildingsIcon;

  const saveButtonLabel = props.addBranchDialog.isEditMode
    ? t('common.saveChanges')
    : t('common.create');

  const isLimitBlocked = props.addBranchDialog.isLimitReached;

  return (
    <DialogWrapper
      open={props.addBranchDialog.isOpen}
      onOpenChange={props.addBranchDialog.closeDialog}
      title={dialogTitle}
      icon={dialogIcon}
      cancelLabel={t('branches.addBranchDialog.cancelButton')}
      confirmType="submit"
      confirmDisabled={isLimitBlocked}
      renderConfirmButton={({ formId, disabled }) => (
        <LimitedButton
          form={formId}
          type="submit"
          variant="primary"
          layout="dialogAction"
          disabled={disabled}
          disabledReason={
            isLimitBlocked
              ? props.addBranchDialog.branchLimit.message
              : undefined
          }
        >
          {saveButtonLabel}
        </LimitedButton>
      )}
    >
      <DialogWrapperForm
        form={props.addBranchDialog.form}
        onSubmit={props.addBranchDialog.onSubmit}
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
                    normalizeIlPsOnBlur
                    placeholder={t('branches.addBranchDialog.phonePlaceholder')}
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
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
