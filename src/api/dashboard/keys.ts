export const keys = {
  all: ['dashboard'] as const,
  init: () => [...keys.all, 'init'] as const,
  stats: () => [...keys.all, 'stats'] as const,
  popularTreatments: () => [...keys.all, 'popular-treatments'] as const,
  visitorStats: (days: number) => [...keys.all, 'visitor-stats', days] as const,
  cashFlow: (period: 'weekly' | 'monthly') =>
    [...keys.all, 'cash-flow', period] as const,
  salesStats: () => [...keys.all, 'sales-stats'] as const,
  stockOverview: () => [...keys.all, 'stock-overview'] as const,
  dentistPatients: (dentistId: string) =>
    [...keys.all, 'dentist-patients', dentistId] as const
};

export const dashboardKeys = keys;
