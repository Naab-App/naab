import type { ReactNode } from 'react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  type ProfileRowAction,
  ProfileRowActionButton
} from '@/components/pages/_app/settings/tab-profile/profile-row-action-button';
import { cn } from '@/utils/common/cn';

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
      {props.action && <ProfileRowActionButton action={props.action} />}
      {props.control && (
        <div className="flex items-center shrink-0">{props.control}</div>
      )}
    </div>
  );
}

export function SettingsValueRow(props: SettingsValueRowProps) {
  return (
    <SettingsRowShell action={props.action} bordered>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
        <TruncateText
          as="span"
          className="shrink-0 text-xs md:text-sm text-text-secondary"
        >
          {props.label}
        </TruncateText>
        {typeof props.value === 'string' || typeof props.value === 'number' ? (
          <TruncateText className="w-fit min-w-0 text-sm md:text-base text-text-primary">
            {String(props.value)}
          </TruncateText>
        ) : (
          <div className="min-w-0 overflow-hidden text-sm md:text-base text-text-primary">
            {props.value}
          </div>
        )}
      </div>
    </SettingsRowShell>
  );
}

export function SettingsDescriptionRow(props: SettingsDescriptionRowProps) {
  return (
    <SettingsRowShell
      action={props.action}
      control={props.children}
      bordered={props.bordered}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-y-0.5 overflow-hidden">
        <TruncateText
          as="span"
          className="text-xs md:text-sm font-medium text-text-primary"
        >
          {props.title}
        </TruncateText>
        {props.description && (
          <TruncateText
            as="span"
            className="text-[10px] md:text-sm text-text-secondary"
          >
            {props.description}
          </TruncateText>
        )}
      </div>
    </SettingsRowShell>
  );
}
