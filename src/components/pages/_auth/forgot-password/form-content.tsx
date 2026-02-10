import { useTranslation } from 'react-i18next';

import { Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { ForgotPasswordHook } from '@/hooks/pages/_auth';

interface FormContentProps {
  forgotPassword: ForgotPasswordHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  return (
    <Form form={props.forgotPassword.form} className="flex flex-col gap-y-4">
      <props.forgotPassword.form.Field name="email">
        {(field) => (
          <FormItem errors={field.state.meta.errors}>
            <FormLabel required>
              {t('forgotPassword.formContent.emailLabel')}
            </FormLabel>
            <FormControl>
              <Input
                id="email"
                type="email"
                size="lg"
                placeholder={t('forgotPassword.formContent.emailPlaceholder')}
                autoComplete="email"
                autoFocus
                disabled={props.forgotPassword.isLoading}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      </props.forgotPassword.form.Field>
      <Button
        variant="primary"
        className="font-medium"
        size="lgp"
        disabled={props.forgotPassword.isLoading}
        loading={props.forgotPassword.isLoading}
      >
        {t('forgotPassword.formContent.submitButton')}
      </Button>
    </Form>
  );
}
