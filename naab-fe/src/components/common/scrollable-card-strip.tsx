import { type ReactNode, type RefObject, useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useHorizontalCardStepScroll } from '@/hooks/common/horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/horizontal-scroll-hints';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface ScrollableCardStripProps {
  children: ReactNode;
  className?: string;
  containerRef?: RefObject<HTMLDivElement | null>;
}

export function ScrollableCardStrip(props: ScrollableCardStripProps) {
  const { t } = useTranslation();
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = props.containerRef ?? internalRef;
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const cardStepScroll = useHorizontalCardStepScroll(scrollContainerRef);
  const { isMobile } = useBreakpoint();
  const touchScreen = useTouchScreen();
  const { bindPress } = useMouseImmediatePress();
  const canClickHints = !isMobile && !touchScreen.isPrimaryTouch;
  const previousCardPress = canClickHints
    ? bindPress(cardStepScroll.scrollToPreviousCard)
    : undefined;
  const nextCardPress = canClickHints
    ? bindPress(cardStepScroll.scrollToNextCard)
    : undefined;
  const showLeftHint = scrollHints.showLeft && !cardStepScroll.hideLeftHint;
  const showRightHint = scrollHints.showRight && !cardStepScroll.hideRightHint;
  const canClickLeftHint = canClickHints && showLeftHint;
  const canClickRightHint = canClickHints && showRightHint;
  const inactiveHintClass = 'pointer-events-none opacity-0';
  const activeHintClass = canClickHints
    ? 'pointer-events-none md:pointer-events-auto cursor-pointer'
    : 'pointer-events-none';

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className={cn(
          '@container flex w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:0.375rem] md:[--stat-gap:1rem] gap-(--stat-gap)',
          props.className
        )}
      >
        {props.children}
      </div>
      <button
        type="button"
        aria-hidden={!canClickLeftHint}
        aria-label={t('common.scrollToPreviousCard')}
        tabIndex={canClickLeftHint ? undefined : -1}
        {...(previousCardPress ?? {})}
        className={cn(
          'absolute inset-y-0 left-0 z-20 w-12 transition-opacity duration-300',
          showLeftHint ? activeHintClass : inactiveHintClass
        )}
      >
        <CaretLeftIcon
          className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </button>
      <button
        type="button"
        aria-hidden={!canClickRightHint}
        aria-label={t('common.scrollToNextCard')}
        tabIndex={canClickRightHint ? undefined : -1}
        {...(nextCardPress ?? {})}
        className={cn(
          'absolute inset-y-0 right-0 z-20 w-12 transition-opacity duration-300',
          showRightHint ? activeHintClass : inactiveHintClass
        )}
      >
        <CaretRightIcon
          className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </button>
    </div>
  );
}
