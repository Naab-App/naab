'use client';

import type { DynamicTooltipMotionAxis } from '@/@types/common/components/dynamic-tooltip/dynamic-tooltip';
import type {
  ActiveTriggerInfo,
  DynamicTooltipTextMotionDirection
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-internal-types';
import {
  TEXT_MOTION_OFFSET_PX,
  TEXT_MOTION_VARIANTS,
  TEXT_TRANSITION
} from '@/components/common/dynamic-tooltip/dynamic-tooltip-styles';
import { AnimatePresence, motion } from 'motion/react';

interface DynamicTooltipLabelProps {
  activeTriggerInfo: ActiveTriggerInfo | null;
  textMotionDirection: DynamicTooltipTextMotionDirection;
  motionAxis: DynamicTooltipMotionAxis;
}

export function DynamicTooltipLabel(props: DynamicTooltipLabelProps) {
  const label = props.activeTriggerInfo?.label;
  const labelKey =
    props.activeTriggerInfo?.triggerId ??
    (typeof label === 'string' || typeof label === 'number'
      ? String(label)
      : 'dynamic-tooltip-label');
  const axisKey: 'x' | 'y' = props.motionAxis === 'vertical' ? 'y' : 'x';
  const offsetMagnitude =
    props.textMotionDirection === 'forward'
      ? TEXT_MOTION_OFFSET_PX
      : -TEXT_MOTION_OFFSET_PX;
  const textMotionCustom = {
    axis: axisKey,
    offset: offsetMagnitude
  };

  return (
    <span className="relative block min-h-4 overflow-visible">
      <AnimatePresence
        custom={textMotionCustom}
        initial={false}
        mode="popLayout"
      >
        <motion.span
          key={labelKey}
          animate="center"
          className="block min-h-4 w-max whitespace-nowrap [font-family:inherit] text-xs font-normal leading-normal"
          custom={textMotionCustom}
          exit="exit"
          initial="enter"
          transition={TEXT_TRANSITION}
          variants={TEXT_MOTION_VARIANTS}
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
