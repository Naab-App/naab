import type { ReactNode } from 'react';
import type { ProfileRowAction } from '@/@types/pages/_app/settings/tab-profile/profile-row-action-button';
import { TruncateText } from '@/components/common/truncate-text';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { ProfileRowActionButton } from '@/components/pages/_app/settings/tab-profile/profile-row-action-button';
import { cn } from '@/utils/common/cn';

const TEXT_COLUMN_CLASSNAME =
  'flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden';
const VALUE_TEXT_CLASSNAME =
  'min-w-0 text-sm md:text-base text-text-primary';

interface SettingsRowShellProps {
  children: ReactNode;
  action?: ProfileRowAction;
  control?: ReactNode;
  bordered?: boolean;
}

interface SettingsValueRowProps {
  label: string;
  value: ReactNode;
  action?: ProfileRowAction;
}

interface SettingsDescriptionRowProps {
  title: string;
  description?: ReactNode;
  action?: ProfileRowAction;
  children?: ReactNode;
  bordered?: boolean;
}

function SettingsRowTrailing(props: {
  action?: ProfileRowAction;
  control?: ReactNode;
}) {
  if (!props.action && !props.control) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      {props.action && <ProfileRowActionButton action={props.action} />}
      {props.control}
    </div>
  );
}

function SettingsRowShell(props: SettingsRowShellProps) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center justify-between gap-3 sm:gap-4 overflow-hidden',
        props.bordered
          ? 'py-3 md:py-4 border-b border-border-default last:border-b-0'
          : 'py-2.5 md:py-5'
      )}
    >
      {props.children}
      <SettingsRowTrailing action={props.action} control={props.control} />
    </div>
  );
}

function SettingsRowValue(props: { value: ReactNode }) {
  const isPlainText =
    typeof props.value === 'string' || typeof props.value === 'number';

  return (
    <TruncateText
      className={cn(VALUE_TEXT_CLASSNAME, isPlainText && 'w-fit')}
    >
      {isPlainText ? String(props.value) : props.value}
    </TruncateText>
  );
}

export function SettingsValueRow(props: SettingsValueRowProps) {
  return (
    <SettingsRowShell action={props.action} bordered>
      <div className={TEXT_COLUMN_CLASSNAME}>
        <TruncateText
          as="span"
          className="shrink-0 text-xs md:text-sm text-text-secondary"
        >
          {props.label}
        </TruncateText>
        <SettingsRowValue value={props.value} />
      </div>
    </SettingsRowShell>
  );
}

export function SettingsDescriptionRow(props: SettingsDescriptionRowProps) {
  const { isMobile } = useBreakpoint();
  const description =
    isMobile && props.descriptionMobile
      ? props.descriptionMobile
      : props.description;

  return (
    <SettingsRowShell
      action={props.action}
      control={props.children}
      bordered={props.bordered}
    >
      <div className={TEXT_COLUMN_CLASSNAME}>
        <TruncateText
          as="span"
          className="text-xs md:text-sm font-medium text-text-primary"
        >
          {props.title}
        </TruncateText>
        {description && (
          <TruncateText
            as="span"
            className="text-[10px] md:text-sm text-text-secondary"
          >
            {description}
          </TruncateText>
        )}
      </div>
    </SettingsRowShell>
  );
}
