import { UserPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PasswordInputWithStrength } from '@/components/common/password-input/password-input-with-strength';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { CreateAdminUserDialogHook } from '@/hooks/pages/_admin/users/create-admin-user-dialog';

interface CreateAdminUserDialogProps {
  dialog: CreateAdminUserDialogHook;
}

export function CreateAdminUserDialog(props: CreateAdminUserDialogProps) {
  const { t } = useTranslation();
  const isDisabled = props.dialog.isProcessing;

  return (
    <DialogWrapper
      open={props.dialog.isOpen}
      onOpenChange={props.dialog.handleOpenChange}
      title={t('adminUsers.createUserDialog.title')}
      subtitle={t('adminUsers.createUserDialog.subtitle')}
      icon={UserPlusIcon}
      isLoading={props.dialog.isProcessing}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('adminUsers.createUserDialog.confirm')}
      confirmType="submit"
      confirmDisabled={props.dialog.isProcessing}
    >
      <DialogWrapperForm
        form={props.dialog.form}
        onSubmit={props.dialog.onSubmit}
      >
        <div className="flex flex-col gap-y-5 px-6">
          <div className="flex flex-col gap-3 md:flex-row md:gap-x-3">
            <FormField
              control={props.dialog.form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem className="flex-1 min-w-0">
                  <FormLabel required>
                    {t('signUp.formContent.firstNameLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      size="lg"
                      placeholder={t(
                        'signUp.formContent.firstNamePlaceholder'
                      )}
                      autoFocus
                      disabled={isDisabled}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={props.dialog.form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem className="flex-1 min-w-0">
                  <FormLabel required>
                    {t('signUp.formContent.lastNameLabel')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      size="lg"
                      placeholder={t(
                        'signUp.formContent.lastNamePlaceholder'
                      )}
                      disabled={isDisabled}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={props.dialog.form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('signUp.formContent.emailLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    size="lg"
                    placeholder={t('signUp.formContent.emailPlaceholder')}
                    autoComplete="email"
                    disabled={isDisabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.dialog.form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('signUp.formContent.passwordLabel')}
                </FormLabel>
                <FormControl>
                  <PasswordInputWithStrength
                    placeholder={t('signUp.formContent.passwordPlaceholder')}
                    autoComplete="new-password"
                    size="lg"
                    disabled={isDisabled}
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
