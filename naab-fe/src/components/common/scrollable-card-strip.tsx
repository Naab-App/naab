import { type ReactNode, useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useHorizontalCardStepScroll } from '@/hooks/common/horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/horizontal-scroll-hints';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface ScrollableCardStripProps {
  children: ReactNode;
  className?: string;
}

export function ScrollableCardStrip(props: ScrollableCardStripProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const cardStepScroll = useHorizontalCardStepScroll(scrollContainerRef);
  const touchScreen = useTouchScreen();
  const { bindPress } = useMouseImmediatePress();
  const scrollLeftPress = touchScreen.isPrimaryTouch
    ? undefined
    : bindPress(cardStepScroll.scrollToPreviousCard);
  const scrollRightPress = touchScreen.isPrimaryTouch
    ? undefined
    : bindPress(cardStepScroll.scrollToNextCard);
  const showLeftHint = scrollHints.showLeft && !cardStepScroll.hideLeftHint;
  const showRightHint = scrollHints.showRight && !cardStepScroll.hideRightHint;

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
        {...(scrollLeftPress ?? {})}
        className={cn(
          'absolute inset-y-0 left-0 z-20 w-12 transition-opacity duration-300',
          touchScreen.isPrimaryTouch ? 'pointer-events-none' : 'cursor-pointer',
          showLeftHint
            ? !touchScreen.isPrimaryTouch && 'md:pointer-events-auto'
            : 'pointer-events-none opacity-0'
        )}
      >
        <CaretLeftIcon
          className="pointer-events-none absolute left-2 top-1/2 size-4 -translate-y-1/2 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </button>
      <button
        type="button"
        {...(scrollRightPress ?? {})}
        className={cn(
          'absolute inset-y-0 right-0 z-20 w-12 transition-opacity duration-300',
          touchScreen.isPrimaryTouch ? 'pointer-events-none' : 'cursor-pointer',
          showRightHint
            ? !touchScreen.isPrimaryTouch && 'md:pointer-events-auto'
            : 'pointer-events-none opacity-0'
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
