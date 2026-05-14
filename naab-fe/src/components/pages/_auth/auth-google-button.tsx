import { type ComponentProps, useCallback, useRef, useState } from 'react';
import { appEnv } from '@/config/env';
import { type CredentialResponse, GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';
import { GoogleIcon } from '@/assets/pages/_auth/sign-in';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/utils/common/cn';
import { shouldUseGoogleFedCm } from '@/utils/common/google-fedcm';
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
  const useGoogleFedCm = shouldUseGoogleFedCm();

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
          size="lgTall"
          layout="full"
          className={cn(
            'pointer-events-none text-[14px] border-border-default font-medium',
            isShellActive && 'bg-background-surface'
          )}
          disabled={props.disabled}
          loading={props.loading}
          prefixIcon={
            <GoogleIcon className="shrink-0" aria-label={props.logoAlt} />
          }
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
                use_fedcm_for_prompt: useGoogleFedCm,
                use_fedcm_for_button: useGoogleFedCm,
                theme: 'outline',
                size: 'large',
                text: props.googleText,
                shape: 'rectangular',
                logo_alignment: 'left',
                width: '400',
                locale: getGoogleLocale(i18n.language)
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
