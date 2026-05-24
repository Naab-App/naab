import { useCallback } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import type { MouseImmediatePressEvent } from '@/hooks/common/mouse-immediate-press';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { cn } from '@/utils/common/cn';

interface EventHoverActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  className?: string;
  size?: 'compact' | 'comfortable';
  immediatePress?: boolean;
}

export function EventHoverActionButton(props: EventHoverActionButtonProps) {
  const { bindPress } = useMouseImmediatePress();

  const invokeAction = useCallback(
    (event: MouseImmediatePressEvent) => {
      event.stopPropagation();
      if (event.button !== 0) return;
      event.preventDefault();
      props.onClick();
    },
    [props.onClick]
  );

  const pressProps = props.immediatePress
    ? bindPress(invokeAction)
    : {
        onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
          event.stopPropagation();
        },
        onClick: invokeAction
      };

  return (
    <IconButton
      variant="ghost"
      size="iconXs"
      icon={props.icon}
      tooltip={props.label}
      tooltipContentProps={{ side: 'top' }}
      className={cn(
        props.size === 'comfortable' ? 'size-11 min-h-11 min-w-11' : 'size-7',
        props.className
      )}
      data-calendar-event-action
      {...pressProps}
    />
  );
}
