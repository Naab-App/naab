import { WarningCircleIcon } from '@phosphor-icons/react';

interface PickerConflictErrorProps {
  error: string;
  compact?: boolean;
}

export function PickerConflictError(props: PickerConflictErrorProps) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 border-t border-error/20 bg-error/5">
      <WarningCircleIcon
        size={props.compact ? 16 : 18}
        weight="fill"
        className="text-error shrink-0"
      />
      <span className="text-sm text-error">{props.error}</span>
    </div>
  );
}
