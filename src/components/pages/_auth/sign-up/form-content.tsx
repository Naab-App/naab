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
import type { SignUpHook } from '@/hooks/pages/_auth';
import { cn } from '@/utils/common';

export interface FormContentProps {
  signUp: SignUpHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  const isLoading = props.signUp.isLoading;
  const hasInvitationEmail = !!props.signUp.invitation?.email;

  return (
    <Form form={props.signUp.form} className="flex flex-col gap-y-4">
      <div className="flex flex-col gap-y-3">
        <div className="flex gap-x-3">
          <props.signUp.form.Field name="firstName">
            {(field) => (
              <FormItem className="flex-1" errors={field.state.meta.errors}>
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
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.signUp.form.Field>
          <props.signUp.form.Field name="lastName">
            {(field) => (
              <FormItem className="flex-1" errors={field.state.meta.errors}>
                <FormLabel required>
                  {t('signUp.formContent.lastNameLabel')}
                </FormLabel>
                <FormControl>
                  <Input
                    id="lastName"
                    size="lg"
                    placeholder={t('signUp.formContent.lastNamePlaceholder')}
                    disabled={isLoading}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          </props.signUp.form.Field>
        </div>
        <props.signUp.form.Field name="email">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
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
        </props.signUp.form.Field>
        <props.signUp.form.Field name="password">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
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
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        </props.signUp.form.Field>
      </div>
      <Button
        variant="primary"
        className="font-medium"
        size="lgp"
        disabled={isLoading}
        loading={props.signUp.isEmailLoading}
      >
        {t('signUp.formContent.submitButton')}
      </Button>
      <Separator text={t('signUp.formContent.separator')} />
      <div className="flex flex-col gap-y-3">
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <img src={GoogleLogo} alt={t('signUp.formContent.googleLogoAlt')} />
          }
          className="text-[14px] font-medium"
          disabled={isLoading}
          loading={props.signUp.isGoogleLoading}
          onClick={() => props.signUp.onGoogleLogin()}
        >
          {t('signUp.formContent.googleButton')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <img
              src={FacebookLogo}
              alt={t('signUp.formContent.facebookLogoAlt')}
            />
          }
          className="text-[14px] font-medium"
          disabled={isLoading}
          loading={props.signUp.isFacebookLoading}
          onClick={() => props.signUp.onFacebookLogin()}
        >
          {t('signUp.formContent.facebookButton')}
        </Button>
      </div>
    </Form>
  );
}
