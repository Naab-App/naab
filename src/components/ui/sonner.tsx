import type * as React from 'react';
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';

const WRAPPER_BASE =
  'flex items-center justify-center size-8 rounded-lg shrink-0';

const WRAPPER_SPRING = { type: 'spring', duration: 0.4, bounce: 0.15 } as const;
const ICON_SPRING = {
  type: 'spring',
  duration: 0.4,
  bounce: 0.2,
  delay: 0.06
} as const;

const TOAST_ICONS = {
  success: (
    <motion.span
      key="toast-success"
      className={`${WRAPPER_BASE} bg-primary/10`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={WRAPPER_SPRING}
    >
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <CheckCircleIcon className="size-4.5 text-primary" weight="duotone" />
      </motion.span>
    </motion.span>
  ),
  error: (
    <motion.span
      key="toast-error"
      className={`${WRAPPER_BASE} bg-error/10 self-start`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={WRAPPER_SPRING}
    >
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <XCircleIcon className="size-4.5 text-error" weight="duotone" />
      </motion.span>
    </motion.span>
  ),
  warning: (
    <motion.span
      key="toast-warning"
      className={`${WRAPPER_BASE} bg-warning/10`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={WRAPPER_SPRING}
    >
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <WarningIcon className="size-4.5 text-warning" weight="duotone" />
      </motion.span>
    </motion.span>
  ),
  info: (
    <motion.span
      key="toast-info"
      className={`${WRAPPER_BASE} bg-primary/10`}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={WRAPPER_SPRING}
    >
      <motion.span
        className="flex items-center justify-center"
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={ICON_SPRING}
      >
        <InfoIcon className="size-4.5 text-primary" weight="duotone" />
      </motion.span>
    </motion.span>
  ),
  loading: (
    <motion.span
      key="toast-loading"
      className={`${WRAPPER_BASE} bg-primary/10`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <CircleNotchIcon
        className="size-4.5 animate-spin text-primary"
        weight="bold"
      />
    </motion.span>
  )
};

const TOAST_CLASS_NAMES = {
  toast: '!items-center !gap-2 !py-3 !px-3',
  icon: '!size-8 !m-0 !shrink-0 !items-center !justify-center',
  content: '!flex-1 !min-w-0',
  title: '!font-medium !text-text-primary !leading-5 !break-words',
  description: '!text-text-secondary !leading-5 !break-words',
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
