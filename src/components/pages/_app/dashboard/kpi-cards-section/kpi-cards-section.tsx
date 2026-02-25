import { useRef } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { KpiCard } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';
import { cn } from '@/utils/common/cn';

export function KpiCardsSection() {
  const kpiCardsSection = useKpiCardsSection();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);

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
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 left-2 z-10 flex items-center transition-opacity duration-300',
          scrollHints.showLeft ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretLeftIcon
          className="size-4 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-0 right-2 z-10 flex items-center transition-opacity duration-300',
          scrollHints.showRight ? 'opacity-100' : 'opacity-0'
        )}
      >
        <CaretRightIcon
          className="size-4 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </div>
    </div>
  );
}
