import { IconButton } from '@/components/ui/icon-button';

interface EventHoverActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

export function EventHoverActionButton(props: EventHoverActionButtonProps) {
  const handleMouseDown = (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    props.onClick();
  };

  return (
    <div onMouseDown={handleMouseDown}>
      <IconButton
        variant="ghost"
        size="iconXs"
        icon={props.icon}
        tooltip={props.label}
        tooltipContentProps={{ side: 'top' }}
        className="size-7 pointer-events-none"
      />
    </div>
  );
}
