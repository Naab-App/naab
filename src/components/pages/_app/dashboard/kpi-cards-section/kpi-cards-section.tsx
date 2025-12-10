import { UserIcon, UserMinusIcon, UserPlusIcon } from '@phosphor-icons/react';

import { KpiCard, type KpiCardProps } from './kpi-card/kpi-card';

const KPI_CARDS: KpiCardProps[] = [
  {
    title: 'المستخدمون الجدد',
    description: 'عدد المستخدمون الجدد',
    value: '2,780',
    icon: UserPlusIcon,
    change: { value: '+64%', type: 'increase' }
  },
  {
    title: 'المستخدمون المتعثرين',
    description: 'عدد المستخدمون المتعثرين',
    value: '$52,820',
    icon: UserIcon,
    change: { value: '+1,087', type: 'increase' }
  },
  {
    title: 'المستخدمون المحذوفين',
    description: 'عدد المستخدمون المحذوفين',
    value: '42',
    icon: UserMinusIcon,
    change: { value: '-4', type: 'decrease' }
  }
];

export function KpiCardsSection() {
  return (
    <div className="flex gap-x-4">
      {KPI_CARDS.map((card) => (
        <KpiCard
          key={card.title}
          title={card.title}
          description={card.description}
          value={card.value}
          icon={card.icon}
          change={card.change}
        />
      ))}
    </div>
  );
}
