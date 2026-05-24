import type { CSSProperties } from 'react';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface ColumnSettingsItemOverlayProps {
  header: string;
  inDrawer?: boolean;
  style?: CSSProperties;
}

export function ColumnSettingsItemOverlay(
  props: ColumnSettingsItemOverlayProps
) {
  return (
    <div
      style={props.style}
      className={cn(
        'flex cursor-grabbing items-center rounded-md border border-border-default bg-background-surface shadow-sm',
        props.inDrawer ? 'min-h-9 gap-3 px-3 py-2.5' : 'min-h-7 gap-2 px-2 py-2'
      )}
    >
      <span className="rounded p-0.5 text-text-secondary">
        <DotsSixVerticalIcon
          className={props.inDrawer ? 'size-5' : 'size-4'}
          weight="bold"
        />
      </span>
      <TruncateText
        className={cn(
          'flex-1 font-medium text-text-primary',
          props.inDrawer ? 'text-base' : 'text-sm'
        )}
      >
        {props.header}
      </TruncateText>
    </div>
  );
}
