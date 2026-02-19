import { cn } from '@/utils/common/cn';

interface ColumnGroupHeaderProps {
  title: string;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
}

export function ColumnGroupHeader(props: ColumnGroupHeaderProps) {
  return (
    <div className="flex items-center justify-between px-2 pt-2.5 pb-1">
      <span className="text-xs font-medium text-text-tertiary">
        {props.title}
      </span>
      <button
        type="button"
        className={cn(
          'text-xs font-medium text-primary transition-colors cursor-pointer',
          props.actionDisabled
            ? 'cursor-not-allowed opacity-40'
            : 'hover:text-primary/80'
        )}
        onMouseDown={props.onAction}
        disabled={props.actionDisabled}
      >
        {props.actionLabel}
      </button>
    </div>
  );
}
