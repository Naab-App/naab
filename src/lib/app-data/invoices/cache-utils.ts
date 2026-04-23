import type { QueryClient } from '@/lib/react-query-compat';
import { invoicesKeys } from './keys';
import { queryOptions as invoicesQueryOptions } from './query-options';
import { functions } from './requests';
import type { InvoiceListResponse, InvoiceResponse } from './types';
import type { CreateTreatmentPlanResponse } from '../treatment-plans/types';
import type { VisitResponse } from '../visits/types';
import { parseNumeric } from '@/utils/common/currency';

export type InvoiceListItem = InvoiceListResponse['data'][number];

export interface DentistContext {
  myDentistId: string | null;
  invoiceDentistId: string | null;
  commissionRate: number;
}

export function upsertInvoiceInCaches(
  queryClient: QueryClient,
  invoice: InvoiceResponse
): void {
  queryClient.setQueryData(invoicesKeys.detail(invoice.id), invoice);
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      const idx = old.data.findIndex((item) => item.id === invoice.id);
      const listItem = invoice as unknown as InvoiceListItem;
      if (idx >= 0) {
        return {
          ...old,
          data: old.data.map((item, i) => (i === idx ? listItem : item))
        };
      }

      return {
        ...old,
        data: [listItem, ...old.data],
        meta: { ...old.meta, total: old.meta.total + 1 }
      };
    }
  );
}

export async function syncInvoiceFromServer(
  queryClient: QueryClient,
  invoiceId: string
): Promise<void> {
  try {
    const invoice = await queryClient.fetchQuery({
      queryKey: invoicesKeys.detail(invoiceId),
      queryFn: () => functions.getInvoice(invoiceId),
      staleTime: 0
    });
    upsertInvoiceInCaches(queryClient, invoice);
  } catch {
    void 0;
  }
}

export function removeInvoiceFromCaches(
  queryClient: QueryClient,
  invoiceId: string
): void {
  queryClient.removeQueries({ queryKey: invoicesKeys.detail(invoiceId) });
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      if (!old.data.some((item) => item.id === invoiceId)) {
        return old;
      }

      return {
        ...old,
        data: old.data.filter((item) => item.id !== invoiceId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );
}

const PATIENT_INVOICES_LIST_INCLUDE = 'payments,visitDetails' as const;

export function refetchPatientInvoicesWithVisitDetails(
  queryClient: QueryClient,
  patientId: string
): Promise<InvoiceListResponse> {
  return queryClient.fetchQuery({
    ...invoicesQueryOptions.list({
      patientId,
      include: PATIENT_INVOICES_LIST_INCLUDE
    }),
    staleTime: 0
  });
}

export function mergePendingPatientInvoicesFromVisits(
  queryClient: QueryClient,
  patientId: string,
  visits: VisitResponse[]
): void {
  const listKey = invoicesKeys.list({
    patientId,
    include: PATIENT_INVOICES_LIST_INCLUDE
  });

  queryClient.setQueryData<InvoiceListResponse>(listKey, (old) => {
    if (!old) return old;

    let data = [...old.data];

    for (const visit of visits) {
      if (!visit.invoiceId) continue;

      const total = parseNumeric(visit.totalPrice);
      const paid = parseNumeric(visit.invoicePaidAmount ?? 0);
      const balance = Math.max(0, total - paid);
      const row: InvoiceListItem = {
        id: visit.invoiceId,
        invoiceNumber: '0',
        patientId: visit.patientId,
        organizationId: visit.organizationId,
        visitId: visit.id,
        treatmentPlanId: visit.treatmentPlanId ?? null,
        title: visit.title ?? '',
        totalAmount: String(total),
        paidAmount: String(paid),
        balance: String(balance),
        status: (visit.invoiceStatus ?? 'draft') as InvoiceListItem['status'],
        billingTargetType: visit.treatmentPlanId ? 'treatment_plan' : 'visit',
        visitDetails: {
          id: visit.id,
          title: visit.title ?? null,
          dentistName: visit.dentistName ?? null
        },
        treatments: visit.toothTreatments.map((t) => ({
          id: t.id,
          treatmentName: t.treatmentName,
          toothNumber: t.toothNumber,
          effectivePrice: String(t.effectivePrice)
        })),
        payments: [],
        createdAt: visit.createdAt,
        updatedAt: visit.updatedAt
      };

      const idx = data.findIndex((item) => item.id === visit.invoiceId);
      if (idx >= 0) {
        data[idx] = { ...data[idx], ...row };
      } else {
        data = [row, ...data];
      }
    }

    return {
      ...old,
      data
    };
  });
}

export function mergePendingPatientInvoiceFromCreatedTreatmentPlan(
  queryClient: QueryClient,
  patientId: string,
  plan: CreateTreatmentPlanResponse
): void {
  if (!plan.invoice) return;

  const inv = plan.invoice;
  const listKey = invoicesKeys.list({
    patientId,
    include: PATIENT_INVOICES_LIST_INCLUDE
  });

  queryClient.setQueryData<InvoiceListResponse>(listKey, (old) => {
    if (!old) return old;

    const row: InvoiceListItem = {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patientId: plan.patientId,
      organizationId: plan.organizationId,
      visitId: null,
      treatmentPlanId: plan.id,
      title: plan.title,
      totalAmount: inv.totalAmount,
      paidAmount: inv.paidAmount,
      balance: inv.balance,
      status: inv.status,
      billingTargetType: 'treatment_plan',
      treatmentPlan: { id: plan.id, title: plan.title },
      payments: [],
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt
    };

    const data = [...old.data];
    const idx = data.findIndex((item) => item.id === inv.id);
    if (idx >= 0) {
      data[idx] = { ...data[idx], ...row };
    } else {
      data.unshift(row);
    }

    return {
      ...old,
      data
    };
  });
}
