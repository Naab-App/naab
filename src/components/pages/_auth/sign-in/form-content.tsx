import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { AuthGoogleButton } from '@/components/pages/_auth/auth-google-button';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { SignInHook } from '@/hooks/pages/_auth/sign-in';
import { cn } from '@/utils/common/cn';

interface FormContentProps {
  signIn: SignInHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  const isLoading = props.signIn.isEmailLoading || props.signIn.isGoogleLoading;
  const shouldAutoFocusPassword = props.signIn.shouldAutoFocusPassword;

  return (
    <Form<SignInFormSchema>
      form={props.signIn.form}
      onSubmit={props.signIn.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <div className="flex flex-col gap-y-3">
        <FormField
          control={props.signIn.form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('signIn.formContent.emailLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="lg"
                  placeholder={t('signIn.formContent.emailPlaceholder')}
                  autoComplete="email"
                  autoFocus={!shouldAutoFocusPassword}
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.signIn.form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {t('signIn.formContent.passwordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  id="password"
                  placeholder={t('signIn.formContent.passwordPlaceholder')}
                  autoComplete="current-password"
                  autoFocus={shouldAutoFocusPassword}
                  size="lg"
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Link
          to="/forgot-password"
          className={cn(
            buttonVariants({ variant: 'link', size: 'sm' }),
            'text-primary self-start -mt-1 opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline'
          )}
        >
          {t('signIn.formContent.forgotPassword')}
        </Link>
      </div>
      <Button
        variant="primary"
        size="lgTall"
        layout="full"
        className="font-medium"
        disabled={isLoading}
        loading={props.signIn.isEmailLoading}
      >
        {t('signIn.formContent.submitButton')}
      </Button>
      <AuthGoogleButton
        label={t('signIn.formContent.googleButton')}
        logoAlt={t('signIn.formContent.googleLogoAlt')}
        separatorLabel={t('signIn.formContent.separator')}
        googleText="signin_with"
        disabled={isLoading}
        loading={props.signIn.isGoogleLoading}
        onSuccess={props.signIn.onGoogleLogin}
        onError={props.signIn.onGoogleLoginError}
      />
    </Form>
  );
}
