import { useTranslation } from 'react-i18next';

import { Form, PasswordInput } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import type { SetNewPasswordHook } from '@/hooks/pages/_auth';

interface FormContentProps {
  setNewPassword: SetNewPasswordHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  return (
    <Form form={props.setNewPassword.form} className="flex flex-col gap-y-4">
      <div className="flex flex-col gap-y-3">
        <props.setNewPassword.form.Field name="password">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
              <FormLabel required>
                {t('setNewPassword.formContent.passwordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  id="password"
                  placeholder={t(
                    'setNewPassword.formContent.passwordPlaceholder'
                  )}
                  autoComplete="new-password"
                  autoFocus
                  size="lg"
                  disabled={props.setNewPassword.isLoading}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        </props.setNewPassword.form.Field>
        <props.setNewPassword.form.Field name="confirmPassword">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
              <FormLabel required>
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
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        </props.setNewPassword.form.Field>
      </div>
      <Button
        variant="primary"
        className="font-medium"
        size="lgp"
        disabled={props.setNewPassword.isLoading}
        loading={props.setNewPassword.isLoading}
      >
        {t('setNewPassword.formContent.submitButton')}
      </Button>
    </Form>
  );
}
