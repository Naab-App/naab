import { CheckIcon, StethoscopeIcon } from '@phosphor-icons/react';

import { cn } from '@/utils/common';

interface ClinicSelectionCardProps {
  isSelected: boolean;
  name: string;
  address: string;
  onClick: () => void;
}

export function ClinicSelectionCard(props: ClinicSelectionCardProps) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        'flex items-center outline-none justify-between bg-background-surface/50 rounded-2xl px-5 border py-4 min-w-90 transition-colors duration-150 text-start',
        props.isSelected
          ? 'border-border-dark cursor-default bg-base'
          : 'cursor-pointer hover:bg-background-surface active:bg-background-surface/70 focus-within:bg-background-elevated/80 focus-visible:border-border-dark'
      )}
    >
      <div className="flex items-center gap-x-3">
        <div className="flex size-11 rounded-full bg-background-elevated full-center">
          <StethoscopeIcon className="size-6 text-text-secondary" weight="regular" />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-primary text-sm font-medium">{props.name}</p>
          <p className="text-text-secondary text-xs">{props.address}</p>
        </div>
      </div>
      <div>{props.isSelected && <CheckIcon weight="regular" />}</div>
    </button>
  );
}
