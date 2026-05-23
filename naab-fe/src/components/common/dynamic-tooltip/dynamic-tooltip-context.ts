'use client';

import { createContext, useContext } from 'react';
import type { DynamicTooltipHandle } from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import type { TriggerRegistration } from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';

export interface DynamicTooltipContextValue {
  handle: DynamicTooltipHandle;
  isOpen: boolean;
  activeTriggerId: string | null;
  openDelay: number;
  registerTrigger: (
    triggerId: string,
    registration: TriggerRegistration
  ) => void;
  unregisterTrigger: (triggerId: string, element: HTMLElement | null) => void;
  activateTrigger: (triggerId: string) => void;
  closeTooltip: () => void;
  scheduleClose: () => void;
  cancelClose: () => void;
  resetOpenDelayOnTriggerChange: boolean;
  getTriggerIdForTarget: (target: EventTarget | null) => string | null;
  containsInteractiveTarget: (target: EventTarget | null) => boolean;
}

export const DynamicTooltipContext =
  createContext<DynamicTooltipContextValue | null>(null);

export function useOptionalDynamicTooltipHandleContext() {
  return useContext(DynamicTooltipContext)?.handle ?? null;
}

export function useDynamicTooltipContext(): DynamicTooltipContextValue {
  const value = useContext(DynamicTooltipContext);

  if (value == null) {
    throw new Error(
      'DynamicTooltipTrigger must be used within DynamicTooltipProvider'
    );
  }

  return value;
}
