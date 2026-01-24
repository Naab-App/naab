import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { useCalendarContext } from '../calendar-context';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

export function FullScreenButton() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();
  const tooltipText = calendar.isFullScreen
    ? t('common.tooltips.exitFullscreen')
    : t('common.tooltips.enterFullscreen');

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              variant="outline"
              size="equal"
              className={cn(
                'size-9 md:size-10',
                calendar.isFullScreen &&
                  'bg-primary/10 hover:bg-primary/15 border-primary/20'
              )}
              onClick={calendar.onFullScreenToggle}
              aria-label={tooltipText}
            />
          }
        >
          {calendar.isFullScreen ? (
            <ArrowsInSimpleIcon className="size-5 text-secondary-foreground" />
          ) : (
            <ArrowsOutSimpleIcon className="size-5 text-text-secondary" />
          )}
        </TooltipTrigger>
        <TooltipContent>{tooltipText}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
