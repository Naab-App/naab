import { useEffect, useState } from 'react';
import { Outlet } from '@tanstack/react-router';
import { QuickActions } from '@/components/common/quick-actions/quick-actions';
import { GuestQuickActions } from '@/components/pages/_auth/guest-quick-actions';
import { cn } from '@/utils/common/cn';

interface AuthLayoutShellProps {
  showSignOut?: boolean;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  quickActionsMode?: 'full' | 'guest' | 'none';
}

function AuthShaderBackground() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let frameId = 0;
    let timeoutId = 0;

    const showImage = (src: string) => {
      if (!isMounted) {
        return;
      }

      setImageSrc(src);
      frameId = window.requestAnimationFrame(() => {
        if (isMounted) {
          setIsVisible(true);
        }
      });
    };

    const image = new Image();
    const loadImage = () => {
      image.decoding = 'async';
      image.setAttribute('fetchpriority', 'low');
      image.onload = () => {
        const decodedImage =
          typeof image.decode === 'function'
            ? image.decode().catch(() => undefined)
            : Promise.resolve();

        void decodedImage.then(() => showImage(image.src));
      };

      void import('@/assets/pages/_auth/shadow-shader.webp')
        .then(({ default: src }) => {
          if (isMounted) {
            image.src = src;
          }
        })
        .catch(() => undefined);
    };

    frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(loadImage, 0);
    });

    return () => {
      isMounted = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      image.onload = null;
    };
  }, []);

  const backgroundStyle = imageSrc
    ? {
        backgroundImage: `url("${imageSrc}")`
      }
    : undefined;
  const shaderLayerClassName =
    'absolute inset-0 bg-cover bg-center bg-no-repeat';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 z-0 pointer-events-none opacity-0 transition-opacity duration-1000 ease-out motion-reduce:transition-none',
        isVisible && 'opacity-100'
      )}
    >
      <div
        className={shaderLayerClassName}
        style={backgroundStyle}
      />
      <div
        className={shaderLayerClassName}
        style={backgroundStyle}
      />
      <div
        className={cn(shaderLayerClassName, 'scale-y-[-1] opacity-60')}
        style={backgroundStyle}
      />
    </div>
  );
}

export function AuthLayoutShell(props: AuthLayoutShellProps) {
  const isGuestMode = props.quickActionsMode === 'guest';
  const guestTypographyStyle = isGuestMode
    ? {
        fontFamily:
          "var(--guest-auth-font-family, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Tahoma, Arial, sans-serif)"
      }
    : undefined;

  return (
    <main
      style={guestTypographyStyle}
      className="relative flex justify-center items-center min-h-dvh bg-background-base overflow-hidden"
    >
      <AuthShaderBackground />
      {props.quickActionsMode === 'guest' ? (
        <GuestQuickActions />
      ) : props.quickActionsMode !== 'none' ? (
        <QuickActions
          showSignOut={props.showSignOut}
          onSignOut={props.onSignOut}
          isSigningOut={props.isSigningOut}
        />
      ) : null}
      <div className="relative z-10 w-full flex justify-center">
        <Outlet />
      </div>
    </main>
  );
}
