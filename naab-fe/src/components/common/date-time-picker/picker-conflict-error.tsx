import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  type LocalizedMessage,
  resolveLocalizedMessage
} from '@/utils/common/localized-message';

interface PickerConflictErrorProps {
  error: LocalizedMessage | string;
  compact?: boolean;
}

export function PickerConflictError(props: PickerConflictErrorProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 border-t border-error/20 bg-error/5">
      <WarningCircleIcon
        size={props.compact ? 16 : 18}
        weight="fill"
        className="text-error shrink-0"
      />
      <span className="text-sm text-error">
        {resolveLocalizedMessage(t, props.error)}
      </span>
    </div>
  );
}
