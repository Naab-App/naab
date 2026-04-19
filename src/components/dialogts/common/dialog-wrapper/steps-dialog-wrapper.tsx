import type { ReactNode } from 'react';
import { type Icon, type IconWeight } from '@phosphor-icons/react';

interface StepsDialogStepWrapperProps {
  title: string;
  icon: Icon;
  iconWeight?: IconWeight;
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
  nextAsStepNext?: boolean;
  backAsStepPrevious?: boolean;
  hideFooter?: boolean;
}
