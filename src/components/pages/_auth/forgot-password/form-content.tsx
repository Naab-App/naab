import type { ForgotPasswordFormSchema } from '@/schemas/pages/_auth/forgot-password';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { ForgotPasswordHook } from '@/hooks/pages/_auth/forgot-password';

interface FormContentProps {
  forgotPassword: ForgotPasswordHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();

  return (
    <Form<ForgotPasswordFormSchema>
      form={props.forgotPassword.form}
      onSubmit={props.forgotPassword.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <FormField
        control={props.forgotPassword.form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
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
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <Button
        variant="primary"
        size="lgTall"
        layout="full"
        className="font-medium"
        disabled={props.forgotPassword.isLoading}
        loading={props.forgotPassword.isLoading}
      >
        {t('forgotPassword.formContent.submitButton')}
      </Button>
    </Form>
  );
}
