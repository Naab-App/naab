'use client';

import type { ReactNode } from 'react';
import { QuestionIcon } from '@phosphor-icons/react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface FormLabelHintProps {
  content: ReactNode;
  className?: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

export function FormLabelHint(props: FormLabelHintProps) {
  const touchScreen = useTouchScreen();
  const showTooltip = !touchScreen.isPrimaryTouch;

  const hintTrigger = (
    <span
      data-slot="form-label-hint"
      data-no-focus
      className={cn(
        'inline-flex shrink-0 text-text-tertiary',
        showTooltip &&
          'cursor-help transition-colors hover:text-text-secondary',
        props.className
      )}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      <QuestionIcon className="size-3.5" weight="regular" />
    </span>
  );

  if (!showTooltip) {
    return hintTrigger;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={hintTrigger} />
        <TooltipContent
          align="center"
          side={props.side ?? 'top'}
          className="w-max whitespace-nowrap [text-wrap:nowrap]"
        >
          <span className="block whitespace-nowrap">{props.content}</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
