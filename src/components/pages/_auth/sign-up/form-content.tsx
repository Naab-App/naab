import type { SignUpFormSchema } from '@/schemas/pages/_auth/sign-up';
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
import type { SignUpHook } from '@/hooks/pages/_auth';

export interface FormContentProps {
  signUp: SignUpHook;
}

export function FormContent(props: FormContentProps) {
  const { t } = useTranslation();
  return (
    <Form<SignUpFormSchema>
      form={props.signUp.form}
      onSubmit={props.signUp.onSubmit}
      className="flex flex-col gap-y-4"
    >
      <div className="flex flex-col gap-y-3">
        <div className="flex gap-x-2">
          <FormField
            control={props.signUp.form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input
                    id="firstName"
                    size="2xl"
                    roundness="full"
                    placeholder={t('signUp.formContent.firstNamePlaceholder')}
                    autoFocus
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
              <FormItem>
                <FormControl>
                  <Input
                    id="lastName"
                    size="2xl"
                    roundness="full"
                    placeholder={t('signUp.formContent.lastNamePlaceholder')}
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
              <FormControl>
                <Input
                  id="email"
                  type="email"
                  size="2xl"
                  roundness="full"
                  placeholder={t('signUp.formContent.emailPlaceholder')}
                  autoComplete="email"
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
              <FormControl>
                <Input
                  id="password"
                  type="password"
                  placeholder={t('signUp.formContent.passwordPlaceholder')}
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
        {t('signUp.formContent.submitButton')}
      </Button>
      <Separator text={t('signUp.formContent.separator')} />
      <Button
        type="button"
        variant="outline"
        size="2xl"
        roundness="full"
        prefixIcon={
          <img src={GoogleLogo} alt={t('signUp.formContent.googleLogoAlt')} />
        }
        className="text-[14px]"
        onClick={() => props.signUp.onGoogleLogin()}
      >
        {t('signUp.formContent.googleButton')}
      </Button>
    </Form>
  );
}
