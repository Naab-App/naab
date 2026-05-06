import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;
export declare function getPatientLedgerBalance(ctx: ReadCtx, patientId: Id<'patients'>): Promise<number>;
export declare function appendLedgerEntry(ctx: WriteCtx, clinicId: Id<'clinics'>, patientId: Id<'patients'>, amount: number, type: 'payment_credit' | 'refund_credit' | 'manual_adjustment', refType: string, refId: string, createdBy?: Id<'users'>): Promise<import("convex/values").GenericId<"patientLedger">>;
export {};
