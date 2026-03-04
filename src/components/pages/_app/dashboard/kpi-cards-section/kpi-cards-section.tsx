import { useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { KpiCard } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { useHorizontalCardStepScroll } from '@/hooks/common/use-horizontal-card-step-scroll';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useTouchScreen } from '@/hooks/common/use-touch-screen';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';
import { cn } from '@/utils/common/cn';

export function KpiCardsSection() {
  const { t } = useTranslation();
  const kpiCardsSection = useKpiCardsSection();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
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
          '@container flex overflow-x-auto overflow-y-hidden snap-x snap-proximity [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden',
          '[--kpi-gap:0.375rem] md:[--kpi-gap:1rem] gap-(--kpi-gap) px-2.5 md:px-6 lg:px-0',
          'scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6 lg:scroll-ps-0 lg:scroll-pe-0'
        )}
      >
        {kpiCardsSection.kpiCards.map((card) => (
          <KpiCard key={card.titleKey} kpiCard={card} />
        ))}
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
