import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/utils/common/cn';

export function FullScreenButton() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const tooltipText = calendar.isFullScreen
    ? t('common.tooltips.exitFullscreen')
    : t('common.tooltips.enterFullscreen');

  return (
    <IconButton
      variant="outline"
      size="equal"
      icon={
        calendar.isFullScreen ? (
          <ArrowsInSimpleIcon className="size-5 text-secondary-foreground" />
        ) : (
          <ArrowsOutSimpleIcon className="size-5 text-text-secondary" />
        )
      }
      tooltip={tooltipText}
      className={cn(
        'size-9 md:size-10',
        calendar.isFullScreen &&
          'bg-primary/10 hover:bg-primary/15 border-primary/20'
      )}
      onClick={calendar.onFullScreenToggle}
    />
  );
}
