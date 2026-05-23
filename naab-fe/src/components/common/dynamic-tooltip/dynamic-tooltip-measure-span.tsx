'use client';

import type { ReactNode, RefObject } from 'react';
import { tooltipMeasureSpanClassName } from '@/components/common/dynamic-tooltip/dynamic-tooltip-styles';

interface DynamicTooltipMeasureSpanProps {
  label: ReactNode;
  hidden: boolean;
  measureRef: RefObject<HTMLSpanElement | null>;
}

export function DynamicTooltipMeasureSpan(props: DynamicTooltipMeasureSpanProps) {
  return (
    <span
      ref={props.measureRef}
      className={tooltipMeasureSpanClassName}
      hidden={props.hidden}
      style={{ visibility: 'hidden' }}
    >
      {props.label}
    </span>
  );
}
