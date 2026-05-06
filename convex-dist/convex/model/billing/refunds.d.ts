import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function applyLifoRefund(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, invoiceId: Id<'invoices'>, refundAmount: number, reason: string, triggeredByEntity: string, userId: Id<'users'>): Promise<Id<"paymentRefunds">[]>;
