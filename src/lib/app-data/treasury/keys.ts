import type { TreasuryQueryParams } from './types';

export const keys = {
  all: ['treasury'] as const,
  balance: (params?: TreasuryQueryParams) =>
    [...keys.all, 'balance', params] as const,
  summary: (params?: TreasuryQueryParams) =>
    [...keys.all, 'summary', params] as const
};

export const treasuryKeys = keys;
