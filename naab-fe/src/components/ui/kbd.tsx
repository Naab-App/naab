import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';
import { isMac } from '@/utils/common/is-mac';

const kbdVariants = cva(
  "text-text-secondary pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm px-0.5 text-xs font-medium select-none [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        default: 'bg-background-muted',
        outline:
          'bg-background-base border border-border-default text-text-tertiary'
      },
      size: {
        md: 'h-6 min-w-6 px-1 rounded-md text-xs'
      },
      pressable: {
        true: 'pointer-events-auto'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

type PlatformLabel = { mac: string; win: string };

const KEY_LABELS: Record<string, string | PlatformLabel> = {
  mod: { mac: '\u2318', win: 'Ctrl' },
  ctrl: { mac: '\u2303', win: 'Ctrl' },
  meta: { mac: '\u2318', win: 'Win' },
  shift: { mac: '\u21E7', win: 'Shift' },
  alt: { mac: '\u2325', win: 'Alt' },
  enter: '\u21B5',
  escape: 'Esc',
  backspace: '\u232B',
  delete: { mac: '\u2326', win: 'Del' },
  arrowup: '\u2191',
  arrowdown: '\u2193',
  arrowleft: '\u2190',
  arrowright: '\u2192',
  space: { mac: '\u2423', win: 'Space' },
  tab: { mac: '\u21E5', win: 'Tab' },
  capslock: { mac: '\u21EA', win: 'Caps' }
};

function getKeyDisplay(keyId: string): string {
  const key = keyId.toLowerCase();
  const label = KEY_LABELS[key];
  if (label) {
    return typeof label === 'string' ? label : isMac ? label.mac : label.win;
  }
  if (key.length === 1) return key.toUpperCase();

  return keyId;
}

type KbdSize = 'sm' | 'md';

type KbdProps = React.ComponentProps<'kbd'> &
  Omit<VariantProps<typeof kbdVariants>, 'size'> & {
    keyId?: string;
    size?: KbdSize;
  };

function Kbd(props: KbdProps) {
  const { variant, size, pressable, className, keyId, children, ...rest } =
    props;

  return (
    <kbd
      data-slot="kbd"
      {...(keyId ? { 'data-key-id': keyId.toLowerCase() } : undefined)}
      className={cn(
        kbdVariants({
          variant,
          size: size === 'md' ? 'md' : undefined,
          pressable
        }),
        className
      )}
      {...rest}
    >
      {keyId ? getKeyDisplay(keyId) : children}
    </kbd>
  );
}

function KbdGroup(props: React.ComponentProps<'div'>) {
  const { className, ...rest } = props;

  return (
    <div
      data-slot="kbd-group"
      className={cn(
        'inline-flex items-center gap-1 ltr:flex-row rtl:flex-row-reverse',
        className
      )}
      {...rest}
    />
  );
}

export { Kbd, KbdGroup };
