import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export function now() {
  return Date.now();
}

export function patientName(patient: Pick<Doc<'patients'>, 'fullName'>) {
  return patient.fullName.trim();
}

const LINK_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LINK_CODE_LENGTH = 10;


export function generatePatientLinkCode(): string {
  const bytes = new Uint8Array(LINK_CODE_LENGTH);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < LINK_CODE_LENGTH; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = '';
  for (let i = 0; i < LINK_CODE_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    code += LINK_CODE_ALPHABET[byte % LINK_CODE_ALPHABET.length];
  }

  return code;
}

export function generatePatientLinkToken(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

function getVisitStartSortTimestamp(
  visit: Pick<Doc<'visits'>, 'scheduledAt' | 'createdAt'>
) {
  return visit.scheduledAt ?? visit.createdAt;
}

export async function listLiveVisitsForPlan(
  ctx: ReadCtx,
  treatmentPlanId: Id<'treatmentPlans'>
) {
  const visits = await ctx.db
    .query('visits')
    .withIndex('by_treatment_plan', (q) => q.eq('treatmentPlanId', treatmentPlanId))
    .collect();

  return visits
    .filter((visit) => visit.deletedAt === undefined)
    .sort(
      (left, right) =>
        getVisitStartSortTimestamp(left) - getVisitStartSortTimestamp(right) ||
        left.createdAt - right.createdAt ||
        left._creationTime - right._creationTime
    );
}

export function getTreatmentPlanSortCreatedAt(
  plan: Pick<Doc<'treatmentPlans'>, 'createdAt'>,
  visits: Array<Pick<Doc<'visits'>, 'createdAt'>>
) {
  return visits.reduce(
    (oldestCreatedAt, visit) => Math.min(oldestCreatedAt, visit.createdAt),
    plan.createdAt
  );
}

export async function listLivePaymentsForInvoice(
  ctx: ReadCtx,
  invoiceId: Id<'invoices'>
) {
  return await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
    .collect();
}
