import type { SignUpFormSchema } from '@/schemas/pages/_auth/sign-up';
import { GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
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
import type { SignUpHook } from '@/hooks/pages/_auth/sign-up';
import { cn } from '@/utils/common/cn';
import { getGoogleLocale } from '@/utils/common/google-locale';

export interface FormContentProps {
  signUp: SignUpHook;
}

export function FormContent(props: FormContentProps) {
  const { t, i18n } = useTranslation();
  const isLoading = props.signUp.isLoading;
  const hasInvitationEmail = !!props.signUp.invitation?.email;
  // const isEmailSignUpDisabled = true;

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
      {/* <Tooltip>
        <TooltipTrigger
          render={
            <span className="w-full cursor-not-allowed">
              <Button
                variant="primary"
                weight="medium"
                size="lgp"
                className="w-full"
                disabled={isLoading || isEmailSignUpDisabled}
              >
                {t('signUp.formContent.submitButton')}
              </Button>
            </span>
          }
        />
        <TooltipContent side="top">
          {t('signUp.formContent.emailSignUpDisabledTooltip')}
        </TooltipContent>
      </Tooltip> */}
      <Button
        type="submit"
        variant="primary"
        weight="medium"
        size="lgp"
        className="w-full"
        disabled={isLoading}
      >
        {t('signUp.formContent.submitButton')}
      </Button>
      <Separator text={t('signUp.formContent.separator')} />
      <div className="relative w-full group">
        <Button
          type="button"
          variant="outline"
          size="lgp"
          prefixIcon={
            <GoogleIcon
              size={20}
              aria-label={t('signUp.formContent.googleLogoAlt')}
            />
          }
          className="w-full text-[14px]"
          weight="medium"
          disabled={isLoading}
          loading={props.signUp.isGoogleLoading}
          tabIndex={-1}
          aria-hidden={isLoading ? undefined : true}
        >
          {t('signUp.formContent.googleButton')}
        </Button>
        {!isLoading && (
          <div
            className="absolute inset-0 z-10 opacity-[0.01] overflow-hidden flex justify-center items-center [&>div]:w-full [&>div]:h-full"
          >
            <GoogleLogin
              onSuccess={props.signUp.onGoogleLogin}
              onError={props.signUp.onGoogleLoginError}
              auto_select={false}
              use_fedcm_for_prompt
              use_fedcm_for_button
              theme="outline"
              size="large"
              text="continue_with"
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
            <FacebookIcon
              size={20}
              aria-label={t('signUp.formContent.facebookLogoAlt')}
            />
          }
        className="text-[14px]"
        weight="medium"
        disabled={isLoading}
        loading={props.signUp.isFacebookLoading}
        onClick={() => props.signUp.onFacebookLogin()}
      >
        {t('signUp.formContent.facebookButton')}
      </Button> */}
    </Form>
  );
}
