import { type ReactNode, type RefObject, useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useHorizontalCardStepScroll } from '@/hooks/common/use-horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useTouchScreen } from '@/hooks/common/use-touch-screen';
import { cn } from '@/utils/common/cn';

interface ScrollableCardStripProps {
  children: ReactNode;
  className?: string;
  containerRef?: RefObject<HTMLDivElement | null>;
}

export function ScrollableCardStrip({
  children,
  className,
  containerRef: externalRef
}: ScrollableCardStripProps) {
  const { t } = useTranslation();
  const internalRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = externalRef ?? internalRef;
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const cardStepScroll = useHorizontalCardStepScroll(scrollContainerRef);
  const touchScreen = useTouchScreen();
  const showLeftHint = scrollHints.showLeft && !cardStepScroll.hideLeftHint;
  const showRightHint = scrollHints.showRight && !cardStepScroll.hideRightHint;

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className={cn(
          '@container flex w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:0.375rem] md:[--stat-gap:1rem] gap-[var(--stat-gap)]',
          className
        )}
      >
        {children}
      </div>
      {!touchScreen && (
        <button
          type="button"
          aria-label={t('common.scrollToPreviousCard')}
          onClick={cardStepScroll.scrollToPreviousCard}
          className={cn(
            'absolute inset-y-0 left-0 z-10 flex w-12 cursor-pointer items-center justify-start ps-2 transition-opacity duration-300',
            showLeftHint
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          )}
        >
          <CaretLeftIcon
            className="size-4 text-text-secondary animate-scroll-hint-left"
            weight="bold"
          />
        </button>
      )}
      {!touchScreen && (
        <button
          type="button"
          aria-label={t('common.scrollToNextCard')}
          onClick={cardStepScroll.scrollToNextCard}
          className={cn(
            'absolute inset-y-0 right-0 z-10 flex w-12 cursor-pointer items-center justify-end pe-2 transition-opacity duration-300',
            showRightHint
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          )}
        >
          <CaretRightIcon
            className="size-4 text-text-secondary animate-scroll-hint-right"
            weight="bold"
          />
        </button>
      )}
    </div>
  );
}
