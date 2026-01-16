import type { ReactNode } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';

interface ProfileRowProps {
  label: string;
  value: ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: ButtonProps['variant'];
  };
}

interface ProfileRowComponentProps {
  props: ProfileRowProps;
}

export function ProfileRow(props: ProfileRowComponentProps) {
  const rowProps = props.props;
  return (
    <div className="flex items-center justify-between py-4 border-b border-border-default last:border-b-0">
      <div className="flex items-center gap-x-8">
        <span className="text-sm text-text-secondary min-w-32">
          {rowProps.label}
        </span>
        <div className="text-sm text-text-primary">{rowProps.value}</div>
      </div>
      {rowProps.action && (
        <Button
          variant={rowProps.action.variant ?? 'outline'}
          size="lg"
          onClick={rowProps.action.onClick}
          disabled={rowProps.action.disabled}
        >
          {rowProps.action.label}
        </Button>
      )}
    </div>
  );
}
