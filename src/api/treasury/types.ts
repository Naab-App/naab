import type { UseQueryOptions } from '@tanstack/react-query';

export interface TreasuryQueryParams {
  startDate?: string;
  endDate?: string;
}

export interface TreasuryBalanceResponse {
  totalRevenue: number;
  clinicRevenue: number;
  dentistPayouts: number;
  totalExpenses: number;
  netClinicRevenue: number;
  period: {
    start: string;
    end: string;
  } | null;
}

export interface DentistEarning {
  dentistId: string;
  dentistName: string;
  commissionRate: number;
  totalEarnings: number;
  procedureCount: number;
}

export interface RecentTransaction {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: number;
  clinicShare: number;
  dentistShare: number;
  receivedAt: string;
}

export interface TreasurySummaryResponse {
  totalRevenue: number;
  clinicRevenue: number;
  dentistPayouts: number;
  totalExpenses: number;
  netClinicRevenue: number;
  byDentist: DentistEarning[];
  recentTransactions: RecentTransaction[];
}

export type TreasuryQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
