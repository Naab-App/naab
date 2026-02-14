import type * as React from 'react';
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';

const ICON_WRAPPER =
  'flex items-center justify-center size-8 rounded-lg shrink-0 transition-colors duration-300';

const ICON_ANIMATION = 'animate-in fade-in zoom-in-75 duration-300';

const TOAST_ICONS = {
  success: (
    <span className={`${ICON_WRAPPER} bg-primary/10`}>
      <CheckCircleIcon
        className={`size-4.5 text-primary ${ICON_ANIMATION}`}
        weight="duotone"
      />
    </span>
  ),
  error: (
    <span className={`${ICON_WRAPPER} bg-error/10 self-start`}>
      <XCircleIcon
        className={`size-4.5 text-error ${ICON_ANIMATION}`}
        weight="duotone"
      />
    </span>
  ),
  warning: (
    <span className={`${ICON_WRAPPER} bg-warning/10`}>
      <WarningIcon
        className={`size-4.5 text-warning ${ICON_ANIMATION}`}
        weight="duotone"
      />
    </span>
  ),
  info: (
    <span className={`${ICON_WRAPPER} bg-primary/10`}>
      <InfoIcon
        className={`size-4.5 text-primary ${ICON_ANIMATION}`}
        weight="duotone"
      />
    </span>
  ),
  loading: (
    <span className={`${ICON_WRAPPER} bg-primary/10`}>
      <CircleNotchIcon
        className="size-4.5 animate-spin text-primary"
        weight="bold"
      />
    </span>
  )
};

const TOAST_CLASS_NAMES = {
  toast: '!items-center !gap-0 !py-3 !px-3',
  content: '!flex-1',
  title: '!font-medium !text-text-primary !leading-5',
  actionButton: '!hidden',
  cancelButton: '!hidden',
  closeButton: '!hidden'
};

const TOAST_STYLE = {
  '--normal-bg': 'var(--background-base)',
  '--normal-text': 'var(--text-primary)',
  '--normal-border': 'var(--border-default)',
  '--border-radius': 'var(--radius-xl)',
  fontFamily: 'inherit'
} as React.CSSProperties;

function Toaster(props: ToasterProps) {
  const { theme = 'system' } = useTheme();
  const direction = useDirection();
  const breakpoint = useBreakpoint();

  const position = breakpoint.isBelow('xl') ? 'bottom-center' : 'bottom-right';

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      dir={direction}
      position={position}
      icons={TOAST_ICONS}
      toastOptions={{ classNames: TOAST_CLASS_NAMES }}
      style={TOAST_STYLE}
      {...props}
    />
  );
}

export { Toaster };
