export const treasuryKeys = {
  all: ['treasury'] as const,
  balance: (params?: { startDate?: string; endDate?: string }) =>
    [...treasuryKeys.all, 'balance', params] as const,
  summary: (params?: { startDate?: string; endDate?: string }) =>
    [...treasuryKeys.all, 'summary', params] as const
};
