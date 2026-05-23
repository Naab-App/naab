import type { LocalizedMessage } from '@/utils/common/localized-message';

export interface PickerConflictErrorProps {
  error: LocalizedMessage | string;
  compact?: boolean;
}
