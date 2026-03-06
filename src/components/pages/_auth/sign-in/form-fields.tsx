import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@/components/common/password-input/password-input';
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

interface FormFieldsProps {
  signIn: SignInHook;
}

export function FormFields(props: FormFieldsProps) {
  const { t } = useTranslation();
  const isLoading =
    props.signIn.isEmailLoading ||
    props.signIn.isGoogleLoading ||
    props.signIn.isFacebookLoading;
  const hasInvitationEmail = !!props.signIn.invitation?.email;

  return (
    <div className="flex flex-col gap-y-3">
      <FormField
        control={props.signIn.form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel required>{t('signIn.formContent.emailLabel')}</FormLabel>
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
  );
}
