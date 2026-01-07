import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';

import { KpiCard } from './kpi-card/kpi-card';

export function KpiCardsSection() {
  const kpiCardsSection = useKpiCardsSection();

  return (
    <div className="flex gap-x-4">
      {kpiCardsSection.kpiCards.map((card) => (
        <KpiCard
          key={card.titleKey}
          title={kpiCardsSection.t(card.titleKey as never)}
          description={kpiCardsSection.t(card.descriptionKey as never)}
          value={card.value}
          icon={card.icon}
          change={card.change}
        />
      ))}
    </div>
  );
}
