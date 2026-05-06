import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
/**
 * Effective payer for an invoice: service patient when billing is overridden to
 * them; otherwise the family head when the service patient belongs to a family,
 * else the service patient.
 */
export declare function getEffectiveBillingPatientId(invoice: Pick<Doc<'invoices'>, 'patientId' | 'billingPatientId'>, familyHeadPatientId: Id<'patients'> | null): Id<'patients'>;
/**
 * Payments may only be attributed to the invoice patient or their family head
 * (same rule as {@link api.invoices.updateBillingPatient}).
 */
export declare function assertAllowedInvoicePayer(ctx: DbCtx, clinicId: Id<'clinics'>, invoice: Pick<Doc<'invoices'>, 'patientId'>, paidByPatientId: Id<'patients'>): Promise<void>;
export {};
