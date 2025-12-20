import { UserIcon, UserMinusIcon, UserPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { KpiCard, type KpiCardProps } from './kpi-card/kpi-card';

const KPI_CARDS: Array<
  Omit<KpiCardProps, 'title' | 'description'> & {
    titleKey: string;
    descriptionKey: string;
  }
> = [
  {
    titleKey: 'dashboard.kpiCards.newUsers.title',
    descriptionKey: 'dashboard.kpiCards.newUsers.description',
    value: '2,780',
    icon: UserPlusIcon,
    change: { value: '+64%', type: 'increase' }
  },
  {
    titleKey: 'dashboard.kpiCards.churnedUsers.title',
    descriptionKey: 'dashboard.kpiCards.churnedUsers.description',
    value: '$52,820',
    icon: UserIcon,
    change: { value: '+1,087', type: 'increase' }
  },
  {
    titleKey: 'dashboard.kpiCards.deletedUsers.title',
    descriptionKey: 'dashboard.kpiCards.deletedUsers.description',
    value: '42',
    icon: UserMinusIcon,
    change: { value: '-4', type: 'decrease' }
  }
];

export function KpiCardsSection() {
  const { t } = useTranslation();

  return (
    <div className="flex gap-x-4">
      {KPI_CARDS.map((card) => (
        <KpiCard
          key={card.titleKey}
          title={t(card.titleKey as never)}
          description={t(card.descriptionKey as never)}
          value={card.value}
          icon={card.icon}
          change={card.change}
        />
      ))}
    </div>
  );
}
