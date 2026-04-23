import type { ButtonProps } from '@/components/ui/button';

export interface ProfileRowAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  disabledReason?: string | null;
  variant?: ButtonProps['variant'];
  className?: string;
}
