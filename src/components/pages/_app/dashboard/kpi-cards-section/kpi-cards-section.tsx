import { KpiCard } from './kpi-card/kpi-card';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';

export function KpiCardsSection() {
  const kpiCardsSection = useKpiCardsSection();

  return (
    <div className="flex flex-row gap-4 flex-wrap">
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
