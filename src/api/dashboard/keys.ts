export const dashboardKeys = {
  all: ['dashboard'] as const,
  stats: () => [...dashboardKeys.all, 'stats'] as const,
  popularTreatments: () =>
    [...dashboardKeys.all, 'popular-treatments'] as const,
  visitorStats: (days: number) =>
    [...dashboardKeys.all, 'visitor-stats', days] as const,
  cashFlow: (period: 'weekly' | 'monthly') =>
    [...dashboardKeys.all, 'cash-flow', period] as const,
  salesStats: () => [...dashboardKeys.all, 'sales-stats'] as const
};
