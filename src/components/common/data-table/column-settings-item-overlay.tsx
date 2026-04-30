import type { CSSProperties } from 'react';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface ColumnSettingsItemOverlayProps {
  header: string;
  visible: boolean;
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
        'box-border flex items-center rounded-md border border-border-default bg-background-surface shadow-sm outline-none ring-0',
        props.inDrawer ? 'min-h-9 gap-3 px-3 py-2.5' : 'min-h-7 gap-2 px-2 py-2'
      )}
    >
      <div className="cursor-grabbing rounded p-0.5 text-text-secondary">
        <DotsSixVerticalIcon
          className={props.inDrawer ? 'size-5' : 'size-4'}
          weight="bold"
        />
      </div>
      <TruncateText
        className={cn(
          'flex-1 font-medium',
          props.inDrawer ? 'text-base' : 'text-sm',
          props.visible ? 'text-text-primary' : 'text-text-tertiary'
        )}
      >
        {props.header}
      </TruncateText>
      {/* Temporarily disabled: visibility eye in drag overlay
      <div
        className={cn(
          'ms-auto shrink-0 flex items-center justify-center rounded-sm',
          props.inDrawer ? 'size-9' : 'size-7'
        )}
      >
        {props.visible ? (
          <EyeIcon
            className={cn(
              'text-text-secondary',
              props.inDrawer ? 'size-4.5' : 'size-3.5'
            )}
            weight="bold"
          />
        ) : (
          <EyeSlashIcon
            className={cn(
              'text-text-tertiary',
              props.inDrawer ? 'size-4.5' : 'size-3.5'
            )}
            weight="bold"
          />
        )}
      </div>
      */}
    </div>
  );
}
