import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useRef } from 'react';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicStatsSection() {
  const clinic = useClinic();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className="@container flex w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:0.375rem] md:[--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6"
      >
        {clinic.cards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            icon={card.icon}
            variant={card.variant}
            sensitive
          />
        ))}
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 left-2 z-10 flex items-center transition-opacity duration-300 ${
          scrollHints.showLeft ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <CaretLeftIcon
          className="size-4 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-2 z-10 flex items-center transition-opacity duration-300 ${
          scrollHints.showRight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <CaretRightIcon
          className="size-4 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </div>
    </div>
  );
}
