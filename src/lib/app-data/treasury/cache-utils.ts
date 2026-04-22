import type { QueryClient } from '@/lib/react-query-compat';
import { calculateCommissionShare } from '../common/financial-context';
import { treasuryKeys } from './keys';
import type {
  RecentTransaction,
  TreasuryBalanceResponse,
  TreasurySummaryResponse
} from './types';
import { parseNumeric } from '@/utils/common/currency';

export function invalidateTreasuryQueries(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}

export interface PaymentDistributionItem {
  dentistId: string;
  dentistName: string;
  procedureId: string | null;
  amount: number;
  commissionRate: number;
  dentistShare: number;
  clinicShare: number;
}

export interface OptimisticPaymentData {
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  patientName: string;
  totalAmount: number;
  distributions: PaymentDistributionItem[];
}

export interface TreasuryOptimisticContext {
  previousBalanceQueries: Map<string, TreasuryBalanceResponse>;
  previousSummaryQueries: Map<string, TreasurySummaryResponse>;
}

export function saveTreasuryQueries(
  queryClient: QueryClient
): TreasuryOptimisticContext {
  const balanceQueries = queryClient.getQueriesData<TreasuryBalanceResponse>({
    queryKey: [...treasuryKeys.all, 'balance']
  });

  const summaryQueries = queryClient.getQueriesData<TreasurySummaryResponse>({
    queryKey: [...treasuryKeys.all, 'summary']
  });

  return {
    previousBalanceQueries: new Map(
      balanceQueries
        .filter(([, data]) => data !== undefined)
        .map(([key, data]) => [
          JSON.stringify(key),
          data as TreasuryBalanceResponse
        ])
    ),
    previousSummaryQueries: new Map(
      summaryQueries
        .filter(([, data]) => data !== undefined)
        .map(([key, data]) => [
          JSON.stringify(key),
          data as TreasurySummaryResponse
        ])
    )
  };
}

export function restoreTreasuryQueries(
  queryClient: QueryClient,
  context: TreasuryOptimisticContext | undefined
): void {
  if (!context) return;

  for (const [keyStr, data] of context.previousBalanceQueries) {
    queryClient.setQueryData(JSON.parse(keyStr), data);
  }

  for (const [keyStr, data] of context.previousSummaryQueries) {
    queryClient.setQueryData(JSON.parse(keyStr), data);
  }
}

export function optimisticallyAdjustTreasuryTotals(
  queryClient: QueryClient,
  paymentAmount: number,
  commissionRate: number
): void {
  const dentistShare = calculateCommissionShare(
    paymentAmount,
    commissionRate
  );
  const clinicShare = Math.round((paymentAmount - dentistShare) * 100) / 100;

  queryClient.setQueriesData<TreasuryBalanceResponse>(
    { queryKey: [...treasuryKeys.all, 'balance'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(parseNumeric(old.totalRevenue) + paymentAmount),
        clinicRevenue: String(parseNumeric(old.clinicRevenue) + clinicShare),
        dentistPayouts: String(parseNumeric(old.dentistPayouts) + dentistShare),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) + clinicShare
        )
      };
    }
  );

  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(parseNumeric(old.totalRevenue) + paymentAmount),
        clinicRevenue: String(parseNumeric(old.clinicRevenue) + clinicShare),
        dentistPayouts: String(parseNumeric(old.dentistPayouts) + dentistShare),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) + clinicShare
        )
      };
    }
  );
}

export function optimisticallyReduceTreasuryTotals(
  queryClient: QueryClient,
  paymentAmount: number,
  commissionRate: number
): void {
  const dentistShare = calculateCommissionShare(
    paymentAmount,
    commissionRate
  );
  const clinicShare = Math.round((paymentAmount - dentistShare) * 100) / 100;

  queryClient.setQueriesData<TreasuryBalanceResponse>(
    { queryKey: [...treasuryKeys.all, 'balance'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(
          Math.max(0, parseNumeric(old.totalRevenue) - paymentAmount)
        ),
        clinicRevenue: String(
          Math.max(0, parseNumeric(old.clinicRevenue) - clinicShare)
        ),
        dentistPayouts: String(
          Math.max(0, parseNumeric(old.dentistPayouts) - dentistShare)
        ),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) - clinicShare
        )
      };
    }
  );

  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(
          Math.max(0, parseNumeric(old.totalRevenue) - paymentAmount)
        ),
        clinicRevenue: String(
          Math.max(0, parseNumeric(old.clinicRevenue) - clinicShare)
        ),
        dentistPayouts: String(
          Math.max(0, parseNumeric(old.dentistPayouts) - dentistShare)
        ),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) - clinicShare
        )
      };
    }
  );
}

export function optimisticallyUpdateTreasury(
  queryClient: QueryClient,
  paymentData: OptimisticPaymentData
): void {
  const totalClinicShare = paymentData.distributions.reduce(
    (sum, d) => sum + d.clinicShare,
    0
  );
  const totalDentistShare = paymentData.distributions.reduce(
    (sum, d) => sum + d.dentistShare,
    0
  );

  queryClient.setQueriesData<TreasuryBalanceResponse>(
    { queryKey: [...treasuryKeys.all, 'balance'] },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        totalRevenue: String(
          parseNumeric(old.totalRevenue) + paymentData.totalAmount
        ),
        clinicRevenue: String(
          parseNumeric(old.clinicRevenue) + totalClinicShare
        ),
        dentistPayouts: String(
          parseNumeric(old.dentistPayouts) + totalDentistShare
        ),
        netClinicRevenue: String(
          parseNumeric(old.netClinicRevenue) + totalClinicShare
        )
      };
    }
  );

  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      const dentistSharesByDentist = new Map<
        string,
        { amount: number; count: number }
      >();
      for (const dist of paymentData.distributions) {
        const existing = dentistSharesByDentist.get(dist.dentistId) || {
          amount: 0,
          count: 0
        };
        dentistSharesByDentist.set(dist.dentistId, {
          amount: existing.amount + dist.dentistShare,
          count: existing.count + (dist.procedureId ? 1 : 0)
        });
      }

      const updatedByDentist = old.byDentist.map((dentist) => {
        const share = dentistSharesByDentist.get(dentist.dentistId);
        if (!share) return dentist;

        return {
          ...dentist,
          totalEarnings: String(
            parseNumeric(dentist.totalEarnings) + share.amount
          ),
          procedureCount: dentist.procedureCount + share.count
        };
      });

      for (const dist of paymentData.distributions) {
        const existsInList = updatedByDentist.some(
          (d) => d.dentistId === dist.dentistId
        );
        if (!existsInList && dist.dentistShare > 0) {
          updatedByDentist.push({
            dentistId: dist.dentistId,
            dentistName: dist.dentistName,
            commissionRate: dist.commissionRate,
            totalEarnings: String(dist.dentistShare),
            procedureCount: dist.procedureId ? 1 : 0
          });
        }
      }

      const newTransaction: RecentTransaction = {
        paymentId: paymentData.paymentId,
        invoiceId: paymentData.invoiceId,
        invoiceNumber: paymentData.invoiceNumber,
        patientName: paymentData.patientName,
        totalAmount: String(paymentData.totalAmount),
        clinicShare: String(totalClinicShare),
        dentistShare: String(totalDentistShare),
        receivedAt: new Date().toISOString()
      };

      return {
        ...old,
        totalRevenue: String(
          parseNumeric(old.totalRevenue) + paymentData.totalAmount
        ),
        clinicRevenue: String(
          parseNumeric(old.clinicRevenue) + totalClinicShare
        ),
        dentistPayouts: String(
          parseNumeric(old.dentistPayouts) + totalDentistShare
        ),
        byDentist: updatedByDentist,
        recentTransactions: [
          newTransaction,
          ...old.recentTransactions.slice(0, 9)
        ]
      };
    }
  );
}

export interface ProcedureForDistribution {
  id: string;
  dentistId: string | null;
  cost: number;
  scheduledAt: string | Date | null;
  stepOrder?: number;
  paidAmount?: number;
}

export interface DentistCommission {
  id: string;
  name: string;
  commissionRate: number;
}

export function calculatePaymentDistribution(
  paymentAmount: number,
  procedures: ProcedureForDistribution[],
  dentists: DentistCommission[]
): PaymentDistributionItem[] {
  const dentistMap = new Map(dentists.map((d) => [d.id, d]));

  const sortedProcedures = [...procedures].sort((a, b) => {
    if (a.scheduledAt && b.scheduledAt) {
      const dateA = new Date(a.scheduledAt).getTime();
      const dateB = new Date(b.scheduledAt).getTime();
      if (dateA !== dateB) return dateA - dateB;
    } else if (a.scheduledAt) {
      return -1;
    } else if (b.scheduledAt) {
      return 1;
    }

    return (a.stepOrder ?? 0) - (b.stepOrder ?? 0);
  });

  const distributions: PaymentDistributionItem[] = [];
  let remainingPayment = paymentAmount;

  for (const procedure of sortedProcedures) {
    if (remainingPayment <= 0) break;
    if (!procedure.dentistId) continue;

    const alreadyPaid = procedure.paidAmount ?? 0;
    const remainingCost = procedure.cost - alreadyPaid;

    if (remainingCost <= 0) continue;

    const amountForProcedure = Math.min(remainingPayment, remainingCost);
    remainingPayment -= amountForProcedure;

    const dentist = dentistMap.get(procedure.dentistId);
    const commissionRate = dentist?.commissionRate ?? 0;
    const dentistShare = calculateCommissionShare(
      amountForProcedure,
      commissionRate
    );
    const clinicShare =
      Math.round((amountForProcedure - dentistShare) * 100) / 100;

    distributions.push({
      dentistId: procedure.dentistId,
      dentistName: dentist?.name ?? 'Unknown',
      procedureId: procedure.id,
      amount: amountForProcedure,
      commissionRate,
      dentistShare,
      clinicShare
    });
  }

  return distributions;
}

export function createSimpleDistribution(
  paymentAmount: number,
  dentist: DentistCommission
): PaymentDistributionItem[] {
  const dentistShare = calculateCommissionShare(
    paymentAmount,
    dentist.commissionRate
  );
  const clinicShare = Math.round((paymentAmount - dentistShare) * 100) / 100;

  return [
    {
      dentistId: dentist.id,
      dentistName: dentist.name,
      procedureId: null,
      amount: paymentAmount,
      commissionRate: dentist.commissionRate,
      dentistShare,
      clinicShare
    }
  ];
}

export function optimisticallyUpdateDentistCommission(
  queryClient: QueryClient,
  dentistId: string,
  newCommissionRate: number
): void {
  queryClient.setQueriesData<TreasurySummaryResponse>(
    { queryKey: [...treasuryKeys.all, 'summary'] },
    (old) => {
      if (!old) return old;

      const updatedByDentist = old.byDentist.map((dentist) => {
        if (dentist.dentistId !== dentistId) return dentist;

        return {
          ...dentist,
          commissionRate: newCommissionRate
        };
      });

      return {
        ...old,
        byDentist: updatedByDentist
      };
    }
  );
}
