import { IconButton } from '@/components/ui/icon-button';

interface EventHoverActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

export function EventHoverActionButton(props: EventHoverActionButtonProps) {
  const handlePointerDown = (event: React.PointerEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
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
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    />
  );
}
