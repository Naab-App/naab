import { useRef } from 'react';
import NumberFlow, { type Format } from '@number-flow/react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useHorizontalCardStepScroll } from '@/hooks/common/use-horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useTouchScreen } from '@/hooks/common/use-touch-screen';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales/sales-stats-section';

const CURRENCY_FORMAT: Format = {
  style: 'currency',
  currency: 'ILS',
  currencyDisplay: 'symbol',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
};

const INTEGER_FORMAT: Format = {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
  useGrouping: false
};

export function SalesStatsSection() {
  const { t } = useTranslation();
  const salesStatsSection = useSalesStatsSection();
  const hasMounted = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const cardStepScroll = useHorizontalCardStepScroll(scrollContainerRef);
  const touchScreen = useTouchScreen();
  const showLeftHint = scrollHints.showLeft && !cardStepScroll.hideLeftHint;
  const showRightHint = scrollHints.showRight && !cardStepScroll.hideRightHint;
  const shouldAnimate = hasMounted.current;
  if (!hasMounted.current) {
    hasMounted.current = true;
  }

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className="flex @container w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6"
      >
        {salesStatsSection.cards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={
              card.format === 'currency' ? (
                <NumberFlow
                  value={card.value}
                  format={CURRENCY_FORMAT}
                  animated={shouldAnimate}
                  className="tabular-nums"
                />
              ) : (
                <NumberFlow
                  value={card.value}
                  format={INTEGER_FORMAT}
                  animated={shouldAnimate}
                  className="tabular-nums"
                />
              )
            }
            icon={card.icon}
            sensitive
          />
        ))}
      </div>
      {!touchScreen && (
        <button
          type="button"
          aria-label={t('common.scrollToPreviousCard')}
          onClick={cardStepScroll.scrollToPreviousCard}
          className={`absolute inset-y-0 left-0 z-10 flex w-12 cursor-pointer items-center justify-start ps-2 transition-opacity duration-300 ${
            showLeftHint
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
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
          className={`absolute inset-y-0 right-0 z-10 flex w-12 cursor-pointer items-center justify-end pe-2 transition-opacity duration-300 ${
            showRightHint
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          }`}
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
