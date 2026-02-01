import { KpiCard } from './kpi-card/kpi-card';
import { useKpiCardsSection } from '@/hooks/pages/_app/dashboard/kpi-cards-section';

export function KpiCardsSection() {
  const kpiCardsSection = useKpiCardsSection();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5 md:gap-4">
      {kpiCardsSection.kpiCards.map((card, index) => (
        <KpiCard
          key={card.titleKey}
          title={kpiCardsSection.t(card.titleKey as never)}
          description={kpiCardsSection.t(card.descriptionKey as never)}
          value={card.value}
          icon={card.icon}
          change={card.change}
          className={index >= 2 ? 'hidden lg:flex' : undefined}
        />
      ))}
    </div>
  );
}
