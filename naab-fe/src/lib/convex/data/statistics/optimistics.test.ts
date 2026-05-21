import { api as convexApi } from '@/lib/convex/api';
import type { ClinicFinancialSummaryResponse } from '@/lib/convex/data/clinic/types';
import type { DashboardKpiStatsResponse } from '@/lib/convex/data/dashboard/types';
import type { InvoiceResponse } from '@/lib/convex/data/invoices/types';
import { getSalesStatsQueryParams } from '@/lib/convex/data/sales-stats/queries';
import type { SalesStatsResponse } from '@/lib/convex/data/sales-stats/types';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type { StaffContextResponse } from '@/lib/convex/data/staff/types';
import {
  applyStatImpacts,
  buildBillingOutstandingChangeImpacts,
  buildBillingPaymentAddImpacts,
  buildBillingPaymentDeltaImpacts,
  collectInvoiceDeleteStatImpacts
} from '@/lib/convex/data/statistics/optimistics';
import { parseMoneyAmount } from '@naab/shared/financial-stats';
import { PERMISSIONS } from '@naab/shared/rbac';
import { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';
import { describe, expect, test } from 'vitest';

const CONVEX_QUERY = 'convexQuery';
const KPI_STATS_QUERY_NAME = getFunctionName(convexApi.dashboard.getKpiStats);
const SALES_STATS_QUERY_NAME = getFunctionName(
  convexApi.dashboard.getSalesStats
);
const CLINIC_FINANCIAL_SUMMARY_QUERY_NAME = getFunctionName(
  convexApi.clinicOverview.getFinancialSummary
);

function seedOwnScopeViewer(queryClient: QueryClient) {
  const context: StaffContextResponse = {
    role: 'dentist',
    permissions: [PERMISSIONS.MY_INVOICES_READ, PERMISSIONS.MY_VISITS_READ],
    isOwner: false,
    dentistId: 'dentist-1' as StaffContextResponse['dentistId'],
    dentistColor: '#336699',
    commissionRate: 30
  };

  queryClient.setQueryData(
    staffQueries.context(undefined, true).queryKey,
    context
  );
}

function seedKpiStats(
  queryClient: QueryClient,
  data: DashboardKpiStatsResponse
) {
  queryClient.setQueryData(
    [CONVEX_QUERY, KPI_STATS_QUERY_NAME, {}] as const,
    data
  );
}

function seedSalesStats(queryClient: QueryClient, data: SalesStatsResponse) {
  const params = getSalesStatsQueryParams(Date.UTC(2026, 4, 15, 12, 0, 0));
  queryClient.setQueryData(
    [CONVEX_QUERY, SALES_STATS_QUERY_NAME, params] as const,
    data
  );
}

function seedClinicFinancialSummary(
  queryClient: QueryClient,
  data: ClinicFinancialSummaryResponse
) {
  queryClient.setQueryData(
    [CONVEX_QUERY, CLINIC_FINANCIAL_SUMMARY_QUERY_NAME, {}] as const,
    data
  );
}

function buildDeleteInvoiceFixture(): InvoiceResponse {
  const receivedAt = new Date(Date.UTC(2026, 4, 10, 12, 0, 0)).toISOString();

  return {
    id: 'invoice-1',
    invoiceNumber: 'INV-1',
    patientId: 'patient-1',
    dentistId: 'dentist-1',
    organizationId: 'org-1',
    visitId: 'visit-1',
    treatmentPlanId: null,
    title: 'Visit invoice',
    totalAmount: '200.00',
    paidAmount: '200.00',
    balance: '0.00',
    status: 'paid',
    billingTargetType: 'visit',
    patient: {
      id: 'patient-1',
      fullName: 'Patient One'
    },
    billingPatient: {
      id: 'patient-1',
      fullName: 'Patient One'
    },
    familyHeadPatient: null,
    billingPatientOverrideId: null,
    branchName: null,
    dentistName: 'Dentist One',
    hasTreatments: true,
    treatmentCount: 1,
    paymentCount: 1,
    visitDetails: null,
    visit: {
      id: 'visit-1',
      title: 'Visit',
      dentistId: 'dentist-1',
      dentistName: 'Dentist One',
      commissionRate: 30,
      startTime: receivedAt,
      scheduledAt: receivedAt,
      branchName: null,
      notes: null
    },
    treatmentPlan: null,
    visits: [],
    treatments: [],
    payments: [
      {
        id: 'payment-1',
        invoiceId: 'invoice-1',
        patientId: 'patient-1',
        paidByPatientId: 'patient-1',
        paidByPatientName: 'Patient One',
        organizationId: 'org-1',
        paymentNumber: 1,
        amount: '200.00',
        paymentMethod: 'cash',
        sourceType: 'direct_payment',
        isReadOnly: false,
        reference: null,
        receivedAt,
        notes: null,
        createdAt: receivedAt,
        updatedAt: receivedAt
      }
    ],
    totalDurationMinutes: 0,
    createdAt: receivedAt,
    updatedAt: receivedAt
  } as unknown as InvoiceResponse;
}

describe('applyStatImpacts billing (own scope)', () => {
  test('payment add reduces KPI outstanding and sales totalUnpaid', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    const referenceMs = Date.UTC(2026, 4, 15, 12, 0, 0);
    seedOwnScopeViewer(queryClient);
    seedKpiStats(queryClient, {
      revenue: { total: 0, paymentsCount: 0 },
      outstandingInvoices: { total: 30, count: 1 },
      myPatients: { count: 0 }
    });
    const salesParams = getSalesStatsQueryParams(referenceMs);
    seedSalesStats(queryClient, {
      totalSales: 0,
      totalPayments: 0,
      totalUnpaid: 30,
      period: { start: '2026-05-01', end: '2026-05-31' }
    });

    applyStatImpacts(
      queryClient,
      buildBillingPaymentAddImpacts({
        resourceDentistId: 'dentist-1',
        amount: 100,
        receivedAtMs: Date.UTC(2026, 4, 20, 10, 0, 0),
        commissionRate: 30
      }).concat(
        buildBillingOutstandingChangeImpacts({
          resourceDentistId: 'dentist-1',
          previousTotalAmount: 100,
          previousPaidAmount: 0,
          nextTotalAmount: 100,
          nextPaidAmount: 100,
          commissionRate: 30
        })
      )
    );

    const kpi = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);
    const sales = queryClient.getQueryData<SalesStatsResponse>([
      CONVEX_QUERY,
      SALES_STATS_QUERY_NAME,
      salesParams
    ]);

    expect(kpi?.outstandingInvoices.total).toBe(0);
    expect(kpi?.outstandingInvoices.count).toBe(0);
    expect(sales?.totalUnpaid).toBe(0);
  });

  test('payment add updates KPI revenue with commission', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    seedOwnScopeViewer(queryClient);
    seedKpiStats(queryClient, {
      revenue: { total: 0, paymentsCount: 0 },
      outstandingInvoices: { total: 0, count: 0 },
      myPatients: { count: 2 }
    });

    const receivedAtMs = Date.UTC(2026, 4, 10, 12, 0, 0);
    applyStatImpacts(
      queryClient,
      buildBillingPaymentAddImpacts({
        resourceDentistId: 'dentist-1',
        amount: 100,
        receivedAtMs,
        commissionRate: 30
      })
    );

    const next = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);

    expect(next?.revenue.total).toBe(30);
    expect(next?.revenue.paymentsCount).toBe(1);
    expect(next?.myPatients.count).toBe(2);
  });

  test('payment delta reverses revenue on delete', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    seedOwnScopeViewer(queryClient);
    seedKpiStats(queryClient, {
      revenue: { total: 30, paymentsCount: 1 },
      outstandingInvoices: { total: 0, count: 0 },
      myPatients: { count: 0 }
    });

    applyStatImpacts(
      queryClient,
      buildBillingPaymentDeltaImpacts({
        resourceDentistId: 'dentist-1',
        amountDelta: -100,
        receivedAtMs: Date.UTC(2026, 4, 10, 12, 0, 0),
        commissionRate: 30,
        paymentsCountDelta: -1
      })
    );

    const next = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);

    expect(next?.revenue.total).toBe(0);
    expect(next?.revenue.paymentsCount).toBe(0);
  });

  test('outstanding change adjusts KPI count when crossing zero', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    seedOwnScopeViewer(queryClient);
    seedKpiStats(queryClient, {
      revenue: { total: 0, paymentsCount: 0 },
      outstandingInvoices: { total: 0, count: 0 },
      myPatients: { count: 0 }
    });

    applyStatImpacts(
      queryClient,
      buildBillingOutstandingChangeImpacts({
        resourceDentistId: 'dentist-1',
        previousTotalAmount: 0,
        previousPaidAmount: 0,
        nextTotalAmount: 100,
        nextPaidAmount: 0,
        commissionRate: 30
      })
    );

    let next = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);
    expect(next?.outstandingInvoices.total).toBe(30);
    expect(next?.outstandingInvoices.count).toBe(1);

    applyStatImpacts(
      queryClient,
      buildBillingOutstandingChangeImpacts({
        resourceDentistId: 'dentist-1',
        previousTotalAmount: 100,
        previousPaidAmount: 0,
        nextTotalAmount: 100,
        nextPaidAmount: 100,
        commissionRate: 30
      })
    );

    next = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);
    expect(next?.outstandingInvoices.total).toBe(0);
    expect(next?.outstandingInvoices.count).toBe(0);
  });

  test('payment add updates current-month sales stats for own scope', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    const referenceMs = Date.UTC(2026, 4, 15, 12, 0, 0);
    seedOwnScopeViewer(queryClient);
    const salesParams = getSalesStatsQueryParams(referenceMs);
    seedSalesStats(queryClient, {
      totalSales: 0,
      totalPayments: 0,
      totalUnpaid: 50,
      period: { start: '2026-05-01', end: '2026-05-31' }
    });

    applyStatImpacts(
      queryClient,
      buildBillingPaymentAddImpacts({
        resourceDentistId: 'dentist-1',
        amount: 200,
        receivedAtMs: Date.UTC(2026, 4, 20, 10, 0, 0),
        commissionRate: 50
      })
    );

    const next = queryClient.getQueryData<SalesStatsResponse>([
      CONVEX_QUERY,
      SALES_STATS_QUERY_NAME,
      salesParams
    ]);

    expect(next?.totalSales).toBe(100);
    expect(next?.totalPayments).toBe(1);
    expect(next?.totalUnpaid).toBe(50);
  });

  test('skips KPI patch for other dentist when viewer has own scope only', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    seedOwnScopeViewer(queryClient);
    seedKpiStats(queryClient, {
      revenue: { total: 0, paymentsCount: 0 },
      outstandingInvoices: { total: 0, count: 0 },
      myPatients: { count: 0 }
    });

    const snapshot = applyStatImpacts(
      queryClient,
      buildBillingPaymentAddImpacts({
        resourceDentistId: 'dentist-2',
        amount: 100,
        receivedAtMs: Date.now(),
        commissionRate: 30
      })
    );

    const next = queryClient.getQueryData<DashboardKpiStatsResponse>([
      CONVEX_QUERY,
      KPI_STATS_QUERY_NAME,
      {}
    ]);

    expect(next?.revenue.total).toBe(0);
    expect(snapshot.skippedQueryNames.has(KPI_STATS_QUERY_NAME)).toBe(true);
  });
});

describe('applyStatImpacts clinic treasury', () => {
  test('invoice delete decreases financial summary totalRevenue', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } }
    });
    seedOwnScopeViewer(queryClient);
    seedClinicFinancialSummary(queryClient, {
      totalRevenue: '200.00',
      clinicRevenue: '140.00',
      dentistPayouts: '60.00',
      totalExpenses: '0.00',
      netClinicRevenue: '140.00',
      recentTransactions: []
    } as ClinicFinancialSummaryResponse);

    const invoice = buildDeleteInvoiceFixture();
    applyStatImpacts(
      queryClient,
      collectInvoiceDeleteStatImpacts({
        queryClient,
        invoice,
        deletedAtMs: Date.UTC(2026, 4, 10, 12, 0, 0)
      })
    );

    const summary = queryClient.getQueryData<ClinicFinancialSummaryResponse>([
      CONVEX_QUERY,
      CLINIC_FINANCIAL_SUMMARY_QUERY_NAME,
      {}
    ]);

    expect(parseMoneyAmount(summary?.totalRevenue ?? '0')).toBe(0);
  });
});
