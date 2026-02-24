import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const kbdVariants = cva(
  "text-text-secondary inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm px-1 text-xs font-medium select-none transition-transform duration-100 data-[pressed=true]:scale-85 [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        default: 'bg-background-muted',
        outline:
          'bg-background-base border border-border-default text-text-tertiary'
      },
      size: {
        sm: 'h-5 min-w-5 px-1 text-xs',
        md: 'h-6 min-w-6 px-1.5 rounded-md text-xs'
      },
      pressable: {
        true: 'pointer-events-auto',
        false: 'pointer-events-none'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
      pressable: false
    }
  }
);

let isMacCached: boolean | null = null;

function getIsMac(): boolean {
  if (isMacCached !== null) return isMacCached;
  if (typeof navigator === 'undefined') {
    isMacCached = false;

    return false;
  }
  isMacCached =
    navigator.platform?.toUpperCase().includes('MAC') ||
    navigator.userAgent?.toUpperCase().includes('MAC') ||
    false;

  return isMacCached;
}

const MAC_KEY_MAP: Record<string, string> = {
  mod: '\u2318',
  ctrl: '\u2303',
  shift: '\u21E7',
  alt: '\u2325',
  meta: '\u2318',
  enter: '\u21B5',
  escape: 'Esc',
  backspace: '\u232B',
  delete: '\u2326',
  arrowup: '\u2191',
  arrowdown: '\u2193',
  arrowleft: '\u2190',
  arrowright: '\u2192',
  space: '\u2423',
  tab: '\u21E5',
  capslock: '\u21EA'
};

const DEFAULT_KEY_MAP: Record<string, string> = {
  mod: 'Ctrl',
  ctrl: 'Ctrl',
  shift: 'Shift',
  alt: 'Alt',
  meta: 'Win',
  enter: '\u21B5',
  escape: 'Esc',
  backspace: '\u232B',
  delete: 'Del',
  arrowup: '\u2191',
  arrowdown: '\u2193',
  arrowleft: '\u2190',
  arrowright: '\u2192',
  space: 'Space',
  tab: 'Tab',
  capslock: 'Caps'
};

export type KeyId =
  | 'mod'
  | 'ctrl'
  | 'shift'
  | 'alt'
  | 'meta'
  | 'enter'
  | 'escape'
  | 'backspace'
  | 'delete'
  | 'arrowup'
  | 'arrowdown'
  | 'arrowleft'
  | 'arrowright'
  | 'space'
  | 'tab'
  | 'capslock'
  | (string & {});

export function getKeyDisplay(keyId: string): string {
  const normalized = keyId.toLowerCase();
  const map = getIsMac() ? MAC_KEY_MAP : DEFAULT_KEY_MAP;
  const mapped = map[normalized];
  if (mapped) return mapped;

  if (normalized.length === 1) return normalized.toUpperCase();

  return keyId;
}

export type KbdProps = React.ComponentProps<'kbd'> &
  VariantProps<typeof kbdVariants> & {
    keyId?: KeyId;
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
          size,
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
    <kbd
      data-slot="kbd-group"
      className={cn(
        'inline-flex items-center gap-1 ltr:flex-row rtl:flex-row-reverse',
        className
      )}
      {...(rest as React.ComponentProps<'div'>)}
    />
  );
}

export { Kbd, KbdGroup, kbdVariants };
