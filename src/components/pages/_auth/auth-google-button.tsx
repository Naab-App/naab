import { useCallback, useRef, useState } from 'react';
import { type CredentialResponse, GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { appEnv } from '@/config/env';
import { cn } from '@/utils/common/cn';
import { getGoogleLocale } from '@/utils/common/google-locale';

interface AuthGoogleButtonProps {
  label: string;
  logoAlt: string;
  separatorLabel: string;
  googleText: 'signin_with' | 'continue_with';
  disabled?: boolean;
  loading?: boolean;
  onSuccess: (credentialResponse: CredentialResponse) => void | Promise<void>;
  onError: () => void;
}

export function AuthGoogleButton(props: AuthGoogleButtonProps) {
  const { i18n } = useTranslation();
  const buttonWrapperRef = useRef<HTMLDivElement>(null);
  const [isShellHovered, setIsShellHovered] = useState(false);
  const [isShellFocused, setIsShellFocused] = useState(false);

  const updateHoverState = useCallback((clientX: number, clientY: number) => {
    const rect = buttonWrapperRef.current?.getBoundingClientRect();

    if (!rect) {
      setIsShellHovered(false);

      return;
    }

    const isWithinBounds =
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom;

    setIsShellHovered(isWithinBounds);
  }, []);

  if (!appEnv.VITE_ENABLE_GOOGLE_OAUTH) {
    return null;
  }

  const isShellActive = isShellHovered || isShellFocused;

  return (
    <>
      <Separator text={props.separatorLabel} />
      <div
        ref={buttonWrapperRef}
        className="relative w-full"
        onPointerEnter={(event) =>
          updateHoverState(event.clientX, event.clientY)
        }
        onPointerMove={(event) =>
          updateHoverState(event.clientX, event.clientY)
        }
        onPointerLeave={() => setIsShellHovered(false)}
        onFocusCapture={() => setIsShellFocused(true)}
        onBlurCapture={(event) => {
          const nextTarget = event.relatedTarget as Node | null;

          if (event.currentTarget.contains(nextTarget)) {
            return;
          }

          setIsShellFocused(false);
        }}
      >
        <Button
          type="button"
          variant="outline"
          size="lgp"
          layout="full"
          prefixIcon={
            <GoogleIcon size={20} aria-label={props.logoAlt} />
          }
          className={cn(
            'pointer-events-none text-[14px] border-border-default',
            isShellActive && 'bg-background-surface'
          )}
          weight="medium"
          disabled={props.disabled}
          loading={props.loading}
          tabIndex={-1}
          aria-hidden={props.disabled ? undefined : true}
        >
          {props.label}
        </Button>
        {!props.disabled && !props.loading ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-0 [&>div]:h-full [&>div]:w-full">
            <GoogleLogin
              onSuccess={props.onSuccess}
              onError={props.onError}
              auto_select={false}
              use_fedcm_for_prompt
              use_fedcm_for_button
              theme="outline"
              size="large"
              text={props.googleText}
              shape="rectangular"
              logo_alignment="left"
              width="400"
              locale={getGoogleLocale(i18n.language)}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
