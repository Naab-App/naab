import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { KpiCard } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';

export function KpiCardsSection() {
  const kpiCardsSection = useKpiCardsSection();

  return (
    <ScrollableCardStrip className="overflow-y-hidden [--kpi-gap:0.375rem] md:[--kpi-gap:1rem] gap-(--kpi-gap) px-2.5 md:px-6 lg:px-0 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6 lg:scroll-ps-0 lg:scroll-pe-0">
      {kpiCardsSection.kpiCards.map((card) => (
        <KpiCard key={card.titleKey} kpiCard={card} />
      ))}
    </ScrollableCardStrip>
  );
}
