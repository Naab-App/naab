import type { SetNewPasswordFormSchema } from '@/schemas/pages/_auth/set-new-password';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { PasswordInputWithStrength } from '@/components/common/password-input/password-input-with-strength';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import type { SetNewPasswordHook } from '@/hooks/pages/_auth/set-new-password';

interface FormContentProps {
  setNewPassword: SetNewPasswordHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();

  return (
    <Form<SetNewPasswordFormSchema>
      form={props.setNewPassword.form}
      onSubmit={props.setNewPassword.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <div className="flex flex-col gap-y-3">
        <FormField
          control={props.setNewPassword.form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('setNewPassword.formContent.passwordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInputWithStrength
                  id="password"
                  placeholder={t(
                    'setNewPassword.formContent.passwordPlaceholder'
                  )}
                  autoComplete="new-password"
                  autoFocus
                  size="lg"
                  disabled={props.setNewPassword.isLoading}
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <FormField
          control={props.setNewPassword.form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('setNewPassword.formContent.confirmPasswordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  id="confirmPassword"
                  placeholder={t(
                    'setNewPassword.formContent.confirmPasswordPlaceholder'
                  )}
                  autoComplete="new-password"
                  size="lg"
                  disabled={props.setNewPassword.isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <Button
        variant="primary"
        size="lgTall"
        layout="full"
        className="font-medium"
        disabled={props.setNewPassword.isLoading}
        loading={props.setNewPassword.isLoading}
      >
        {t('setNewPassword.formContent.submitButton')}
      </Button>
    </Form>
  );
}
