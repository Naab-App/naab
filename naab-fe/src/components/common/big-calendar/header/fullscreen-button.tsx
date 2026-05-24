import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

export interface FullScreenButtonProps {
  isFullScreen?: boolean;
  onFullScreenToggle?: () => void;
}

export function FullScreenButton(props: FullScreenButtonProps) {
  const { t } = useTranslation();

  return (
    <IconButton
      variant="outline"
      size="equal"
      icon={props.isFullScreen ? ArrowsInSimpleIcon : ArrowsOutSimpleIcon}
      iconProps={{
        weight: 'regular',
        className: cn(
          'size-5',
          props.isFullScreen
            ? 'text-secondary-foreground'
            : 'text-text-secondary'
        )
      }}
      tooltip={
        props.isFullScreen
          ? t('common.tooltips.exitFullscreen')
          : t('common.tooltips.enterFullscreen')
      }
      className={cn(
        'size-10',
        props.isFullScreen &&
          'bg-primary/10 hover:bg-primary/15 border-primary/20'
      )}
      onClick={props.onFullScreenToggle}
    />
  );
}
