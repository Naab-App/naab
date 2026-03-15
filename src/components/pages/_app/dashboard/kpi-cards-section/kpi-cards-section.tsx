import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { KpiCard } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { KpiCardSkeleton } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card-skeleton';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';

interface KpiCardsSectionProps {
  showInitialSkeleton?: boolean;
}

const KPI_CARD_SKELETON_COUNT = 3;

export function KpiCardsSection(props: KpiCardsSectionProps) {
  const kpiCardsSection = useKpiCardsSection();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });
  const shouldShowSkeleton =
    showInitialSkeleton || kpiCardsSection.isLoading;

  return (
    <ScrollableCardStrip className="overflow-y-hidden [--kpi-gap:0.375rem] md:[--kpi-gap:1rem] gap-(--kpi-gap) px-2.5 md:px-6 lg:px-0 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6 lg:scroll-ps-0 lg:scroll-pe-0">
      {shouldShowSkeleton
        ? Array.from({ length: KPI_CARD_SKELETON_COUNT }).map((_, index) => (
            <KpiCardSkeleton key={`kpi-card-skeleton-${index}`} />
          ))
        : kpiCardsSection.kpiCards.map((card) => (
            <KpiCard key={card.titleKey} kpiCard={card} />
          ))}
    </ScrollableCardStrip>
  );
}
