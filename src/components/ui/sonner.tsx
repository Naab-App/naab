import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      icons={{
        success: (
          <CheckCircleIcon className="size-5 text-success" weight="fill" />
        ),
        info: <InfoIcon className="size-5 text-primary" weight="fill" />,
        warning: <WarningIcon className="size-5 text-warning" weight="fill" />,
        error: <XCircleIcon className="size-5 text-error" weight="fill" />,
        loading: (
          <CircleNotchIcon
            className="size-5 animate-spin text-primary"
            weight="bold"
          />
        )
      }}
      style={
        {
          '--normal-bg': 'var(--background-base)',
          '--normal-text': 'var(--color-popover-foreground)',
          '--normal-border': 'var(--color-border)',
          '--border-radius': 'var(--radius-2xl)'
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
