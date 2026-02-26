import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import { GoogleLogin } from '@react-oauth/google';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { GoogleLogo } from '@/assets/pages/_auth/sign-in';
import { Form } from '@/components/common/form-wrapper';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SignInHook } from '@/hooks/pages/_auth/sign-in';
import { cn } from '@/utils/common/cn';
import { getGoogleLocale } from '@/utils/common/google-locale';

export interface FormContentProps {
  signIn: SignInHook;
}

export function FormContent(props: FormContentProps) {
  const { t, i18n } = useTranslation();
  const isLoading =
    props.signIn.isEmailLoading ||
    props.signIn.isGoogleLoading ||
    props.signIn.isFacebookLoading;
  const hasInvitationEmail = !!props.signIn.invitation?.email;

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
              <FormLabel required>
                {t('signIn.formContent.emailLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="lg"
                  placeholder={t('signIn.formContent.emailPlaceholder')}
                  autoComplete="email"
                  autoFocus={!hasInvitationEmail}
                  disabled={isLoading}
                  readOnly={hasInvitationEmail}
                  className={cn(hasInvitationEmail && 'bg-muted')}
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
              <FormLabel required>
                {t('signIn.formContent.passwordLabel')}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  id="password"
                  placeholder={t('signIn.formContent.passwordPlaceholder')}
                  autoComplete="current-password"
                  autoFocus={hasInvitationEmail}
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
          className="text-sm text-primary hover:underline -mt-1"
        >
          {t('signIn.formContent.forgotPassword')}
        </Link>
      </div>
      <Button
        variant="primary"
        weight="medium"
        size="lgp"
        disabled={isLoading}
        loading={props.signIn.isEmailLoading}
      >
        {t('signIn.formContent.submitButton')}
      </Button>
      <Separator text={t('signIn.formContent.separator')} />
      <div className="relative w-full group">
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <img
              src={GoogleLogo}
              alt={t('signIn.formContent.googleLogoAlt')}
              className="size-5"
            />
          }
          className="w-full text-[14px]"
          weight="medium"
          disabled={isLoading}
          loading={props.signIn.isGoogleLoading}
        >
          {t('signIn.formContent.googleButton')}
        </Button>
        {!isLoading && (
          <div
            className="absolute inset-0 z-10 opacity-[0.01] overflow-hidden flex justify-center items-center [&>div]:w-full [&>div]:h-full"
            aria-hidden
          >
            <GoogleLogin
              onSuccess={props.signIn.onGoogleLogin}
              onError={() => console.error('Google login failed')}
              auto_select={false}
              use_fedcm_for_prompt
              use_fedcm_for_button
              theme="outline"
              size="large"
              text="signin_with"
              shape="rectangular"
              width="400"
              locale={getGoogleLocale(i18n.language)}
            />
          </div>
        )}
      </div>
      {/* <Button
        type="button"
        variant="outline"
        size="lgp"
        prefixIcon={
          <img
            src={FacebookLogo}
            alt={t('signIn.formContent.facebookLogoAlt')}
            className="size-5"
          />
        }
        className="text-[14px]"
        weight="medium"
        disabled={isLoading}
        loading={props.signIn.isFacebookLoading}
        onClick={() => props.signIn.onFacebookLogin()}
      >
        {t('signIn.formContent.facebookButton')}
      </Button> */}
    </Form>
  );
}
