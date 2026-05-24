import { type ComponentProps } from 'react';
import { type CredentialResponse, GoogleLogin } from '@react-oauth/google';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuthGoogleButton } from '@/hooks/pages/_auth/auth-google-button';
import { cn } from '@/utils/common/cn';

interface AuthGoogleButtonProps {
  label: string;
  separatorLabel: string;
  googleText: 'signin_with' | 'continue_with';
  disabled?: boolean;
  loading?: boolean;
  onSuccess: (credentialResponse: CredentialResponse) => void | Promise<void>;
  onError: () => void;
}

export function AuthGoogleButton(props: AuthGoogleButtonProps) {
  const authGoogleButton = useAuthGoogleButton();

  if (!authGoogleButton.isEnabled) {
    return null;
  }

  return (
    <>
      <Separator text={props.separatorLabel} />
      <div
        ref={authGoogleButton.buttonWrapperRef}
        className="relative w-full"
        onPointerEnter={authGoogleButton.handlePointerEnter}
        onPointerMove={authGoogleButton.handlePointerMove}
        onPointerLeave={authGoogleButton.handlePointerLeave}
        onFocusCapture={authGoogleButton.handleFocusCapture}
        onBlurCapture={authGoogleButton.handleBlurCapture}
      >
        <Button
          type="button"
          variant="outline"
          size="lgTall"
          layout="full"
          className={cn(
            'pointer-events-none text-[14px] border-border-default font-medium',
            authGoogleButton.isShellActive && 'bg-background-surface'
          )}
          disabled={props.disabled}
          loading={props.loading}
          prefixIcon={<GoogleIcon className="shrink-0" />}
          tabIndex={-1}
        >
          {props.label}
        </Button>
        {!props.disabled && !props.loading ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-0 [&>div]:h-full [&>div]:w-full">
            <GoogleLogin
              {...({
                onSuccess: props.onSuccess,
                onError: props.onError,
                auto_select: false,
                use_fedcm_for_prompt: authGoogleButton.useGoogleFedCm,
                use_fedcm_for_button: authGoogleButton.useGoogleFedCm,
                theme: 'outline',
                size: 'large',
                text: props.googleText,
                shape: 'rectangular',
                logo_alignment: 'left',
                width: '400',
                locale: authGoogleButton.googleLocale
              } satisfies ComponentProps<typeof GoogleLogin> & {
                locale?: string;
              })}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
