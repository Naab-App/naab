import {
  DotsSixVerticalIcon,
  EyeIcon,
  EyeSlashIcon
} from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface ColumnSettingsItemOverlayProps {
  header: string;
  visible: boolean;
}

export function ColumnSettingsItemOverlay(
  props: ColumnSettingsItemOverlayProps
) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-background-surface px-2 py-1.5 shadow-md ring-1 ring-border-default">
      <div className="cursor-grabbing rounded p-0.5 text-text-secondary">
        <DotsSixVerticalIcon className="size-4" weight="bold" />
      </div>
      <TruncateText
        className={cn(
          'flex-1 text-sm font-medium',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </TruncateText>
      <div className="size-7 shrink-0 flex items-center justify-center rounded-sm">
        {props.visible ? (
          <EyeIcon className="size-4.5 text-text-secondary" weight="bold" />
        ) : (
          <EyeSlashIcon className="size-4.5 text-text-tertiary" weight="bold" />
        )}
      </div>
    </div>
  );
}
