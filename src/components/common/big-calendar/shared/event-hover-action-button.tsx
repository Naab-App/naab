import { IconButton } from '@/components/ui/icon-button';

interface EventHoverActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

export function EventHoverActionButton(props: EventHoverActionButtonProps) {
  const handleMouseDown = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    props.onClick();
  };

  return (
    <IconButton
      variant="ghost"
      size="iconXs"
      icon={props.icon}
      tooltip={props.label}
      tooltipContentProps={{ side: 'top' }}
      className="size-7"
      data-calendar-event-action
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    />
  );
}
