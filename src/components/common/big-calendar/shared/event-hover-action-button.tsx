import { useCallback, useMemo } from 'react';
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
  const immediatePressHandlers = useMemo(
    () =>
      bindPress((event: MouseImmediatePressEvent) => {
        event.stopPropagation();
        if (event.type === 'click') {
          if (event.button !== 0) return;
          event.preventDefault();
        } else if (event.button === 0) {
          event.preventDefault();
        }
        props.onClick();
      }),
    [bindPress, props.onClick]
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      event.stopPropagation();
    },
    []
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      props.onClick();
    },
    [props.onClick]
  );

  const sizeClass =
    props.size === 'comfortable' ? 'size-11 min-h-11 min-w-11' : 'size-7';

  const interactionProps = props.immediatePress
    ? {
        onPointerDown: immediatePressHandlers.onPointerDown,
        onPointerUp: immediatePressHandlers.onPointerUp,
        onPointerCancel: immediatePressHandlers.onPointerCancel,
        onClick: immediatePressHandlers.onClick
      }
    : {
        onPointerDown: handlePointerDown,
        onClick: handleClick
      };

  return (
    <IconButton
      variant="ghost"
      size="iconXs"
      icon={props.icon}
      tooltip={props.label}
      tooltipContentProps={{ side: 'top' }}
      className={cn(sizeClass, props.className)}
      data-calendar-event-action
      {...interactionProps}
    />
  );
}
