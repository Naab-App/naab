import type { MouseEvent } from 'react';
import { PlusCircleIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';

interface SidebarGhostActionProps {
  label: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
}

export function SidebarGhostAction(props: SidebarGhostActionProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      layout="full"
      prefixIcon={PlusCircleIcon}
      prefixIconProps={{
        className: 'size-4 shrink-0',
        weight: 'regular'
      }}
      className="h-8 justify-center gap-x-1 px-2 text-center text-sm font-normal text-secondary-foreground shadow-none"
      disabled={props.disabled}
      onClick={(event) => {
        event.stopPropagation();
        props.onClick?.(event);
      }}
    >
      <TruncateText className="min-w-0 text-start">{props.label}</TruncateText>
    </Button>
  );
}

export function SidebarGhostActionPlaceholder() {
  return <div className="h-0" data-reserved-slot="" />;
}
