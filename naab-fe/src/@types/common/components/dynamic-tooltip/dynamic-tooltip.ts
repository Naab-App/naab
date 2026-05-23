import type { CSSProperties, ReactNode } from 'react';

export type DynamicTooltipMotionAxis = 'horizontal' | 'vertical';

export type DynamicTooltipSide =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'inline-start'
  | 'inline-end';

export type DynamicTooltipAlign = 'start' | 'center' | 'end';

export type DynamicTooltipVariant = 'default' | 'error';

export interface DynamicTooltipHandle {
  open: (triggerId?: string) => void;
  close: () => void;
  readonly isOpen: boolean;
}

export interface DynamicTooltipProviderProps {
  children: ReactNode;
  handle?: DynamicTooltipHandle;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DynamicTooltipSide;
  sideOffset?: number;
  align?: DynamicTooltipAlign;
  collisionPadding?: number;
  className?: string;
  positionerClassName?: string;
  variant?: DynamicTooltipVariant;
  motionAxis?: DynamicTooltipMotionAxis;
  openDelay?: number;
  closeDelay?: number;
  resetOpenDelayOnTriggerChange?: boolean;
}

export type DynamicTooltipTriggerProps = Omit<
  React.ComponentProps<'button'>,
  'children'
> & {
  label: ReactNode;
  disabled?: boolean;
  render?: React.ReactElement;
  children?: ReactNode;
  openDelay?: number;
};

export type DynamicTooltipStyle = CSSProperties & {
  '--transform-origin': string;
};
