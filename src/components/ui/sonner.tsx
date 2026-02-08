import * as React from 'react';

import {
  CaretDownIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { useBreakpoint, useDirection } from '@/hooks/common';

const ICON_WRAPPER =
  'flex items-center justify-center size-8 rounded-lg shrink-0';

const TOAST_ICONS = {
  success: (
    <span className={`${ICON_WRAPPER} bg-primary/10`}>
      <CheckCircleIcon className="size-4.5 text-primary" weight="duotone" />
    </span>
  ),
  error: (
    <span className={`${ICON_WRAPPER} bg-error/10`}>
      <XCircleIcon className="size-4.5 text-error" weight="duotone" />
    </span>
  ),
  warning: (
    <span className={`${ICON_WRAPPER} bg-warning/10`}>
      <WarningIcon className="size-4.5 text-warning" weight="duotone" />
    </span>
  ),
  info: (
    <span className={`${ICON_WRAPPER} bg-primary/10`}>
      <InfoIcon className="size-4.5 text-primary" weight="duotone" />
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
  toast:
    '!items-center has-[[data-description]]:!items-start has-[[data-button]]:!items-start !gap-2 !py-3 !ps-3 !pe-11',
  title: '!font-medium !text-text-primary !leading-5',
  description: '!text-text-secondary !font-normal',
  actionButton:
    '!bg-transparent !text-text-secondary hover:!text-text-primary hover:!bg-secondary !border-0 !rounded-lg !font-medium !transition-colors !duration-150',
  cancelButton:
    '!bg-background-surface !text-text-secondary !border-border-default !rounded-lg !font-medium'
};

const TOAST_STYLE = {
  '--normal-bg': 'var(--background-base)',
  '--normal-text': 'var(--text-primary)',
  '--normal-border': 'var(--border-default)',
  '--border-radius': 'var(--radius-xl)',
  fontFamily: 'inherit'
} as React.CSSProperties;

const DESCRIPTION_SPRING = {
  type: 'spring',
  stiffness: 500,
  damping: 35,
  mass: 0.6
} as const;

interface CollapsibleDescriptionProps {
  children: React.ReactNode;
}

function CollapsibleDescription(props: CollapsibleDescriptionProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const { t } = useTranslation();
  const regionId = React.useId();

  const handleToggle = React.useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  return (
    <>
      <button
        type="button"
        data-description-toggle=""
        onClick={handleToggle}
        aria-label={
          isExpanded
            ? t('common.toast.hideDetails')
            : t('common.toast.showDetails')
        }
        aria-expanded={isExpanded}
        aria-controls={regionId}
      >
        <motion.span
          className="flex"
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={DESCRIPTION_SPRING}
        >
          <CaretDownIcon className="size-3.5" weight="bold" />
        </motion.span>
      </button>
      <motion.span
        id={regionId}
        role="region"
        data-description-region=""
        className="block overflow-hidden"
        initial={false}
        animate={
          isExpanded
            ? { height: 'auto', opacity: 1 }
            : { height: 0, opacity: 0 }
        }
        transition={DESCRIPTION_SPRING}
      >
        <span className="block pt-1">{props.children}</span>
      </motion.span>
    </>
  );
}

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
      closeButton
      icons={TOAST_ICONS}
      toastOptions={{ classNames: TOAST_CLASS_NAMES }}
      style={TOAST_STYLE}
      {...props}
    />
  );
}

export { CollapsibleDescription, Toaster };
