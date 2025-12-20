import { ArrowsInSimpleIcon, ArrowsOutSimpleIcon } from '@phosphor-icons/react';

import { useCalendarContext } from '../calendar-context';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

export function FullScreenButton() {
  const calendar = useCalendarContext();

  return (
    <Button
      variant="outline"
      size="equal"
      className={cn(
        'ms-1.5',
        calendar.isFullScreen && 'bg-primary/10 hover:bg-primary/15 border-primary/20'
      )}
      onClick={calendar.onFullScreenToggle}
      aria-label={
        calendar.isFullScreen ? 'Exit full screen' : 'Enter full screen'
      }
    >
      {calendar.isFullScreen ? (
        <ArrowsInSimpleIcon className="size-5 text-secondary-foreground" />
      ) : (
        <ArrowsOutSimpleIcon className="size-5 text-text-secondary" />
      )}
    </Button>
  );
}
