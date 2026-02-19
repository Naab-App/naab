import type { UseQueryOptions } from '@tanstack/react-query';

export interface TreasuryQueryParams {
  startDate?: string;
  endDate?: string;
  search?: string;
  filter?: string;
}

export interface TreasuryBalanceResponse {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  period: {
    start: string;
    end: string;
  } | null;
}

export interface DentistEarning {
  dentistId: string;
  dentistName: string;
  commissionRate: number;
  totalEarnings: string;
  procedureCount: number;
}

export interface RecentTransaction {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: string;
  clinicShare: string;
  dentistShare: string;
  receivedAt: string;
}

export interface TreasurySummaryResponse {
  totalRevenue: string;
  clinicRevenue: string;
  dentistPayouts: string;
  totalExpenses: string;
  netClinicRevenue: string;
  byDentist: DentistEarning[];
  recentTransactions: RecentTransaction[];
}

export type TreasuryQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
