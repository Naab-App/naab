import type { SignInFormSchema } from '@/schemas/pages/_auth/sign-in';
import { useTranslation } from 'react-i18next';

import { GoogleLogo } from '@/assets/pages/_auth/sign-in';
import { Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import type { SignInHook } from '@/hooks/pages/_auth';

export interface FormContentProps {
  signIn: SignInHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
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
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="2xl"
                  roundness="full"
                  placeholder={t('signIn.formContent.emailPlaceholder')}
                  autoComplete="email"
                  autoFocus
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
              <FormControl>
                <Input
                  id="password"
                  type="password"
                  placeholder={t('signIn.formContent.passwordPlaceholder')}
                  autoComplete="password"
                  size="2xl"
                  roundness="full"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <Button variant="primary" size="xl" roundness="full">
        {t('signIn.formContent.submitButton')}
      </Button>
      <Separator text={t('signIn.formContent.separator')} />
      <Button
        type="button"
        variant="outline"
        size="2xl"
        roundness="full"
        prefixIcon={
          <img src={GoogleLogo} alt={t('signIn.formContent.googleLogoAlt')} />
        }
        className="text-[14px]"
        onClick={() => props.signIn.onGoogleLogin()}
      >
        {t('signIn.formContent.googleButton')}
      </Button>
    </Form>
  );
}
