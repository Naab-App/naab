import type { ReactNode } from 'react';
import type { DynamicTooltipHandle } from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';

export type DynamicTooltipTextMotionDirection = 'forward' | 'backward';

export type DynamicTooltipWidthAnchor = 'left' | 'right' | 'center';

export interface DynamicTooltipController {
  open: (triggerId?: string) => void;
  close: () => void;
  isOpen: () => boolean;
}

export interface InternalDynamicTooltipHandle extends DynamicTooltipHandle {
  setController: (controller: DynamicTooltipController | null) => void;
}

export interface TriggerRegistration {
  element: HTMLElement;
  label: ReactNode;
  width: number | undefined;
  height: number | undefined;
  disabled: boolean | undefined;
}

export interface ActiveTriggerInfo {
  triggerId: string;
  label: ReactNode;
  width: number;
  height: number;
  rect: DOMRect;
}

export interface TooltipLayout {
  width: number;
  height: number;
  top: number;
  left?: number;
  right?: number;
}

export interface MeasuredLabelSize {
  width: number | undefined;
  height: number | undefined;
}
