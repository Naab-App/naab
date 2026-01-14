import type { SignUpFormSchema } from '@/schemas/pages/_auth/sign-up';
import { useTranslation } from 'react-i18next';

import { GoogleLogo } from '@/assets/pages/_auth/sign-in';
import { Form } from '@/components/common';
import { LoadingSpinner } from '@/components/common/loading-spinner';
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
    <Form<SignUpFormSchema>
      form={props.signUp.form}
      onSubmit={props.signUp.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <div className="flex flex-col gap-y-3">
        <FormField
          control={props.signUp.form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('signUp.formContent.nameLabel')}</FormLabel>
              <FormControl>
                <Input
                  id="name"
                  size="xl"
                  placeholder={t('signUp.formContent.namePlaceholder')}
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
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('signUp.formContent.emailLabel')}</FormLabel>
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="xl"
                  placeholder={t('signUp.formContent.emailPlaceholder')}
                  autoComplete="email"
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
          control={props.signUp.form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('signUp.formContent.passwordLabel')}</FormLabel>
              <FormControl>
                <Input
                  id="password"
                  type="password"
                  placeholder={t('signUp.formContent.passwordPlaceholder')}
                  autoComplete="password"
                  size="xl"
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
        variant="primary"
        className="font-medium"
        size="xl"
        disabled={isLoading}
      >
        {isLoading ? (
          <LoadingSpinner size="xs" color="white" removePadding />
        ) : (
          t('signUp.formContent.submitButton')
        )}
      </Button>
      <Separator text={t('signUp.formContent.separator')} />
      <Button
        type="button"
        variant="outline"
        size="xl"
        prefixIcon={
          <img src={GoogleLogo} alt={t('signUp.formContent.googleLogoAlt')} />
        }
        className="text-[14px] font-medium"
        disabled={isLoading}
        onClick={() => props.signUp.onGoogleLogin()}
      >
        {t('signUp.formContent.googleButton')}
      </Button>
    </Form>
  );
}
