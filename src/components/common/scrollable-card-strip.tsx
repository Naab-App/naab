import {
  type ReactNode,
  type RefObject,
  useMemo,
  useRef
} from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useHorizontalCardStepScroll } from '@/hooks/common/use-horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import { useTouchScreen } from '@/hooks/common/use-touch-screen';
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
  const touchScreen = useTouchScreen();
  const { bindPress } = useMouseImmediatePress();
  const previousCardPress = useMemo(() => {
    if (touchScreen.isPrimaryTouch) return null;

    return bindPress(() => cardStepScroll.scrollToPreviousCard());
  }, [
    touchScreen.isPrimaryTouch,
    bindPress,
    cardStepScroll.scrollToPreviousCard
  ]);
  const nextCardPress = useMemo(() => {
    if (touchScreen.isPrimaryTouch) return null;

    return bindPress(() => cardStepScroll.scrollToNextCard());
  }, [
    touchScreen.isPrimaryTouch,
    bindPress,
    cardStepScroll.scrollToNextCard
  ]);
  const showLeftHint = scrollHints.showLeft && !cardStepScroll.hideLeftHint;
  const showRightHint = scrollHints.showRight && !cardStepScroll.hideRightHint;

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className={cn(
          '@container flex w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:0.375rem] md:[--stat-gap:1rem] gap-[var(--stat-gap)]',
          props.className
        )}
      >
        {props.children}
      </div>
      <button
        type="button"
        aria-label={t('common.scrollToPreviousCard')}
        {...(previousCardPress ?? {})}
        className={cn(
          'absolute inset-y-0 left-0 z-10 flex w-12 items-center justify-start ps-2 transition-opacity duration-300',
          touchScreen.isPrimaryTouch
            ? 'pointer-events-none'
            : 'cursor-pointer',
          showLeftHint
            ? !touchScreen.isPrimaryTouch && 'pointer-events-auto'
            : 'pointer-events-none opacity-0'
        )}
      >
        <CaretLeftIcon
          className="size-4 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </button>
      <button
        type="button"
        aria-label={t('common.scrollToNextCard')}
        {...(nextCardPress ?? {})}
        className={cn(
          'absolute inset-y-0 right-0 z-10 flex w-12 items-center justify-end pe-2 transition-opacity duration-300',
          touchScreen.isPrimaryTouch
            ? 'pointer-events-none'
            : 'cursor-pointer',
          showRightHint
            ? !touchScreen.isPrimaryTouch && 'pointer-events-auto'
            : 'pointer-events-none opacity-0'
        )}
      >
        <CaretRightIcon
          className="size-4 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </button>
    </div>
  );
}
