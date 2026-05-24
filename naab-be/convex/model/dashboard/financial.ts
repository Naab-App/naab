import type { Doc, Id } from "../../_generated/dataModel";
import type { ActiveClinicQueryCtx } from "../../functions";

type PaymentFact = Doc<"treasuryPaymentFacts">;

function sumMatching<T>(
  items: Iterable<T>,
  include: (item: T) => boolean,
  amount: (item: T) => number,
): { total: number; count: number } {
  let total = 0;
  let count = 0;
  for (const item of items) {
    if (!include(item)) continue;
    total += amount(item);
    count += 1;
  }
  return { total, count };
}

export function filterLiveInvoices(
  invoices: Doc<"invoices">[],
): Doc<"invoices">[] {
  return invoices.filter((invoice) => invoice.deletedAt === undefined);
}

export function sumInvoiceOutstanding(
  invoices: Doc<"invoices">[],
  fraction = 1,
): { total: number; count: number } {
  let total = 0;
  let count = 0;
  for (const invoice of invoices) {
    const share =
      Math.max(invoice.totalAmount - invoice.paidAmount, 0) * fraction;
    if (share > 0) {
      total += share;
      count += 1;
    }
  }
  return { total, count };
}

export function sumScopedPayments(
  payments: Doc<"payments">[],
  invoiceIds: Set<Id<"invoices">>,
  fraction = 1,
): { total: number; count: number } {
  return sumMatching(
    payments,
    (payment) =>
      invoiceIds.has(payment.invoiceId) && payment.effectiveAmount > 0,
    (payment) => payment.effectiveAmount * fraction,
  );
}

export async function collectClinicPaymentsInPaidAtBounds(
  ctx: Pick<ActiveClinicQueryCtx, "db" | "clinicId">,
  startMs: number | null,
  endMs: number | null,
): Promise<Doc<"payments">[]> {
  return ctx.db
    .query("payments")
    .withIndex("by_clinic_paid_at", (q) => {
      const base = q.eq("clinicId", ctx.clinicId);
      if (startMs !== null && endMs !== null) {
        return base.gte("paidAt", startMs).lte("paidAt", endMs);
      }
      if (startMs !== null) {
        return base.gte("paidAt", startMs);
      }
      if (endMs !== null) {
        return base.lte("paidAt", endMs);
      }
      return base;
    })
    .collect();
}

export function sumLivePaymentFacts(facts: PaymentFact[]): {
  total: number;
  count: number;
} {
  return sumMatching(
    facts,
    (fact) => fact.invoiceDeletedAt === undefined && fact.effectiveAmount > 0,
    (fact) => fact.effectiveAmount,
  );
}
