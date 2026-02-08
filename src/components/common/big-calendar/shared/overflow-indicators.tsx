import { type RefObject, useCallback, useEffect, useMemo, useState } from 'react';

import type { CalendarEvent, EventColor } from '@/@types/common/big-calendar';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { parseISO } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';
import { PIXELS_PER_HOUR } from '@/utils/common/big-calendar';

type Direction = 'above' | 'below';

interface HiddenEvent {
  id: CalendarEvent['id'];
  color: EventColor;
  topPixels: number;
}

interface OverflowIndicatorsProps {
  scrollAreaRef: RefObject<HTMLDivElement | null>;
  events: CalendarEvent[];
  earliestEventHour: number;
  headerOffset?: number;
}

const EVENT_COLOR_CLASSES: Record<EventColor, string> = {
  blue: 'bg-blue-600 dark:bg-blue-500',
  green: 'bg-green-600 dark:bg-green-500',
  red: 'bg-red-600 dark:bg-red-500',
  yellow: 'bg-yellow-600 dark:bg-yellow-500',
  purple: 'bg-purple-600 dark:bg-purple-500',
  gray: 'bg-neutral-600 dark:bg-neutral-500',
  orange: 'bg-orange-600 dark:bg-orange-500'
};

function getEventPixelPosition(
  event: CalendarEvent,
  earliestEventHour: number
): { topPixels: number; bottomPixels: number } {
  const start = parseISO(event.startDate);
  const end = parseISO(event.endDate);

  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const endMinutes = end.getHours() * 60 + end.getMinutes();
  const firstHourMinutes = earliestEventHour * 60;

  const topPixels = ((startMinutes - firstHourMinutes) / 60) * PIXELS_PER_HOUR;
  const bottomPixels = ((endMinutes - firstHourMinutes) / 60) * PIXELS_PER_HOUR;

  return { topPixels, bottomPixels };
}

function useOverflowDetection(
  scrollAreaRef: RefObject<HTMLDivElement | null>,
  events: CalendarEvent[],
  earliestEventHour: number,
  headerOffset: number
): { aboveEvents: HiddenEvent[]; belowEvents: HiddenEvent[] } {
  const [scrollState, setScrollState] = useState({
    scrollTop: 0,
    viewportHeight: 0
  });

  const getViewport = useCallback((): HTMLElement | null => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return null;
    return scrollArea.querySelector(
      '[data-slot="scroll-area-viewport"]'
    ) as HTMLElement | null;
  }, [scrollAreaRef]);

  const updateScrollState = useCallback(() => {
    const viewport = getViewport();
    if (!viewport) return;

    setScrollState((prev) => {
      const nextScrollTop = viewport.scrollTop;
      const nextViewportHeight = viewport.clientHeight;
      if (
        prev.scrollTop === nextScrollTop &&
        prev.viewportHeight === nextViewportHeight
      ) {
        return prev;
      }
      return { scrollTop: nextScrollTop, viewportHeight: nextViewportHeight };
    });
  }, [getViewport]);

  useEffect(() => {
    const viewport = getViewport();
    if (!viewport) return;

    updateScrollState();

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateScrollState();
      });
    };

    viewport.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      updateScrollState();
    });
    resizeObserver.observe(viewport);

    return () => {
      viewport.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [getViewport, updateScrollState]);

  const { aboveEvents, belowEvents } = useMemo(() => {
    const above: HiddenEvent[] = [];
    const below: HiddenEvent[] = [];

    const { scrollTop, viewportHeight } = scrollState;
    if (viewportHeight === 0) return { aboveEvents: above, belowEvents: below };

    const effectiveScrollTop = scrollTop + headerOffset;
    const effectiveBottom = scrollTop + viewportHeight;

    for (const event of events) {
      const { topPixels, bottomPixels } = getEventPixelPosition(
        event,
        earliestEventHour
      );

      if (bottomPixels <= effectiveScrollTop) {
        above.push({ id: event.id, color: event.color, topPixels });
      } else if (topPixels >= effectiveBottom) {
        below.push({ id: event.id, color: event.color, topPixels });
      }
    }

    above.sort((a, b) => a.topPixels - b.topPixels);
    below.sort((a, b) => a.topPixels - b.topPixels);

    return { aboveEvents: above, belowEvents: below };
  }, [events, earliestEventHour, scrollState, headerOffset]);

  return { aboveEvents, belowEvents };
}

function deduplicateColors(hiddenEvents: HiddenEvent[]): EventColor[] {
  const seen = new Set<EventColor>();
  const result: EventColor[] = [];

  for (const event of hiddenEvents) {
    if (!seen.has(event.color)) {
      seen.add(event.color);
      result.push(event.color);
    }
  }

  return result;
}

interface IndicatorStripProps {
  direction: Direction;
  hiddenEvents: HiddenEvent[];
  topOffset: number;
  onScrollToEvents: (direction: Direction) => void;
}

function IndicatorStrip(props: IndicatorStripProps) {
  const { t } = useTranslation();
  const uniqueColors = deduplicateColors(props.hiddenEvents);
  const isAbove = props.direction === 'above';
  const count = props.hiddenEvents.length;

  const ariaLabel = t(`bigCalendar.overflow.${props.direction}`, { count });

  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    props.onScrollToEvents(props.direction);
  };

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      initial={{ opacity: 0, y: isAbove ? -4 : 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: isAbove ? -4 : 4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={cn(
        'absolute inset-x-0 z-20 flex h-8 cursor-pointer items-center justify-center',
        isAbove ? 'top-0' : 'bottom-0'
      )}
      style={isAbove && props.topOffset > 0 ? { top: props.topOffset } : undefined}
      onClick={handleClick}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 h-full',
          isAbove
            ? 'top-0 bg-linear-to-b from-background/80 to-transparent'
            : 'bottom-0 bg-linear-to-t from-background/80 to-transparent'
        )}
      />
      <div className="relative flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 shadow-sm ring-1 ring-border/50 backdrop-blur-sm transition-shadow hover:shadow-md">
        {isAbove ? (
          <CaretUpIcon className="size-3 text-muted-foreground" weight="bold" />
        ) : (
          <CaretDownIcon className="size-3 text-muted-foreground" weight="bold" />
        )}
        <div className="flex items-center gap-1">
          {uniqueColors.map((color) => (
            <div
              key={color}
              className={cn('size-2 rounded-full', EVENT_COLOR_CLASSES[color])}
            />
          ))}
        </div>
        <span className="text-xs tabular-nums font-medium text-muted-foreground">
          {count}
        </span>
      </div>
    </motion.button>
  );
}

export function OverflowIndicators(props: OverflowIndicatorsProps) {
  const headerOffset = props.headerOffset ?? 0;

  const { aboveEvents, belowEvents } = useOverflowDetection(
    props.scrollAreaRef,
    props.events,
    props.earliestEventHour,
    headerOffset
  );

  const handleScrollToEvents = useCallback(
    (direction: Direction) => {
      const scrollArea = props.scrollAreaRef.current;
      if (!scrollArea) return;

      const viewport = scrollArea.querySelector(
        '[data-slot="scroll-area-viewport"]'
      ) as HTMLElement | null;
      if (!viewport) return;

      const targetEvents = direction === 'above' ? aboveEvents : belowEvents;
      if (targetEvents.length === 0) return;

      const padding = PIXELS_PER_HOUR * 0.5;

      if (direction === 'above') {
        const lastAboveEvent = targetEvents[targetEvents.length - 1];
        const targetScroll = Math.max(
          0,
          lastAboveEvent.topPixels - headerOffset - padding
        );
        viewport.scrollTo({ top: targetScroll, behavior: 'smooth' });
      } else {
        const firstBelowEvent = targetEvents[0];
        const targetScroll = Math.max(
          0,
          firstBelowEvent.topPixels - viewport.clientHeight + padding
        );
        viewport.scrollTo({ top: targetScroll, behavior: 'smooth' });
      }
    },
    [props.scrollAreaRef, aboveEvents, belowEvents, headerOffset]
  );

  const hasAbove = aboveEvents.length > 0;
  const hasBelow = belowEvents.length > 0;

  if (!hasAbove && !hasBelow) return null;

  return (
    <AnimatePresence>
      {hasAbove && (
        <IndicatorStrip
          key="above"
          direction="above"
          hiddenEvents={aboveEvents}
          topOffset={headerOffset}
          onScrollToEvents={handleScrollToEvents}
        />
      )}
      {hasBelow && (
        <IndicatorStrip
          key="below"
          direction="below"
          hiddenEvents={belowEvents}
          topOffset={headerOffset}
          onScrollToEvents={handleScrollToEvents}
        />
      )}
    </AnimatePresence>
  );
}
