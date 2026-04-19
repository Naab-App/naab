import type { SignUpFormSchema } from '@/schemas/pages/_auth/sign-up';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { AuthGoogleButton } from '@/components/pages/_auth/auth-google-button';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { SignUpHook } from '@/hooks/pages/_auth/sign-up';

export interface FormContentProps {
  signUp: SignUpHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  const isLoading = props.signUp.isEmailLoading || props.signUp.isGoogleLoading;

  return (
    <Form<SignUpFormSchema>
      form={props.signUp.form}
      onSubmit={props.signUp.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <div className="flex flex-col gap-y-3">
        <div className="flex gap-x-3">
          <FormField
            control={props.signUp.form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel required>
                  {t('signUp.formContent.firstNameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    id="firstName"
                    size="lg"
                    placeholder={t('signUp.formContent.firstNamePlaceholder')}
                    autoFocus
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={props.signUp.form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel required>
                  {t('signUp.formContent.lastNameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    id="lastName"
                    size="lg"
                    placeholder={t('signUp.formContent.lastNamePlaceholder')}
                    disabled={isLoading}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={props.signUp.form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>
                {t('signUp.formContent.emailLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="lg"
                  placeholder={t('signUp.formContent.emailPlaceholder')}
                  autoComplete="email"
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={props.signUp.form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>
                {t('signUp.formContent.passwordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  id="password"
                  placeholder={t('signUp.formContent.passwordPlaceholder')}
                  autoComplete="new-password"
                  size="lg"
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        size="lgTall"
        layout="full"
        className="font-medium"
        disabled={isLoading}
        loading={props.signUp.isEmailLoading}
      >
        {t('signUp.formContent.submitButton')}
      </Button>
      <AuthGoogleButton
        label={t('signUp.formContent.googleButton')}
        logoAlt={t('signUp.formContent.googleLogoAlt')}
        separatorLabel={t('signUp.formContent.separator')}
        googleText="continue_with"
        disabled={isLoading}
        loading={props.signUp.isGoogleLoading}
        onSuccess={props.signUp.onGoogleLogin}
        onError={props.signUp.onGoogleLoginError}
      />
    </Form>
  );
}
