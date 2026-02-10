import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { FacebookLogo, GoogleLogo } from '@/assets/pages/_auth/sign-in';
import { Form, PasswordInput } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SignInHook } from '@/hooks/pages/_auth';
import { cn } from '@/utils/common';

export interface FormContentProps {
  signIn: SignInHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  const isLoading =
    props.signIn.isEmailLoading ||
    props.signIn.isGoogleLoading ||
    props.signIn.isFacebookLoading;
  const hasInvitationEmail = !!props.signIn.invitation?.email;

  return (
    <Form form={props.signIn.form} className="flex flex-col gap-y-4">
      <div className="flex flex-col gap-y-3">
        <props.signIn.form.Field name="email">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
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
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        </props.signIn.form.Field>
        <props.signIn.form.Field name="password">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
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
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        </props.signIn.form.Field>
        <Link
          to="/forgot-password"
          className="text-sm text-primary hover:underline -mt-1"
        >
          {t('signIn.formContent.forgotPassword')}
        </Link>
      </div>
      <Button
        variant="primary"
        className="font-medium"
        size="lgp"
        disabled={isLoading}
        loading={props.signIn.isEmailLoading}
      >
        {t('signIn.formContent.submitButton')}
      </Button>
      <Separator text={t('signIn.formContent.separator')} />
      <div className="flex flex-col gap-y-3">
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <img src={GoogleLogo} alt={t('signIn.formContent.googleLogoAlt')} />
          }
          className="text-[14px] font-medium"
          disabled={isLoading}
          loading={props.signIn.isGoogleLoading}
          onClick={() => props.signIn.onGoogleLogin()}
        >
          {t('signIn.formContent.googleButton')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <img
              src={FacebookLogo}
              alt={t('signIn.formContent.facebookLogoAlt')}
            />
          }
          className="text-[14px] font-medium"
          disabled={isLoading}
          loading={props.signIn.isFacebookLoading}
          onClick={() => props.signIn.onFacebookLogin()}
        >
          {t('signIn.formContent.facebookButton')}
        </Button>
      </div>
    </Form>
  );
}
