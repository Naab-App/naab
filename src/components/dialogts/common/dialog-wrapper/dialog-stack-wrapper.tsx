import { type ReactNode } from 'react';
import { type Icon, type IconWeight } from '@phosphor-icons/react';

interface DialogStackWrapperProps {
  title: string;
  icon: Icon;
  iconWeight?: IconWeight;
  index?: number;
  isLoading?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  headerAction?: ReactNode;
  showBackButton?: boolean;
  backLabel?: string;
  onBack?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextDisabledReason?: string | null;
  nextAsStackNext?: boolean;
  nextAsStackPrevious?: boolean;
  backAsStackPrevious?: boolean;
  hideFooter?: boolean;
  onHeaderBack?: () => void;
}
