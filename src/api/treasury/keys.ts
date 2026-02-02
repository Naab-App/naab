export const keys = {
  all: ['treasury'] as const,
  balance: (params?: { startDate?: string; endDate?: string }) =>
    [...keys.all, 'balance', params] as const,
  summary: (params?: { startDate?: string; endDate?: string }) =>
    [...keys.all, 'summary', params] as const
};

export const treasuryKeys = keys;
