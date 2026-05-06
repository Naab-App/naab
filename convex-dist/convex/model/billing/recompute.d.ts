import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
type WriteCtx = Pick<MutationCtx, 'db'>;
export declare function recomputeVisit(ctx: WriteCtx, clinicId: Id<'clinics'>, visitId: Id<'visits'>): Promise<number>;
export declare function recomputeInvoice(ctx: WriteCtx, clinicId: Id<'clinics'>, invoiceId: Id<'invoices'>, userId?: Id<'users'>): Promise<{
    totalAmount: number;
    paidAmount: number;
    refundedAmount: number;
}>;
export declare function recomputePatient(ctx: WriteCtx, clinicId: Id<'clinics'>, patientId: Id<'patients'>): Promise<void>;
export {};
