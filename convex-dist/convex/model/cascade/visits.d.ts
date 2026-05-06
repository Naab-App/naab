import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
export declare function recomputeOwningInvoiceForVisit(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, visit: {
    _id: Id<'visits'>;
    treatmentPlanId?: Id<'treatmentPlans'>;
}, userId: Id<'users'>): Promise<{
    _id: import("convex/values").GenericId<"invoices">;
    _creationTime: number;
    deletedAt?: number | undefined;
    cancelledAt?: number | undefined;
    cancellationReason?: string | undefined;
    treatmentPlanId?: import("convex/values").GenericId<"treatmentPlans"> | undefined;
    visitId?: import("convex/values").GenericId<"visits"> | undefined;
    billingPatientId?: import("convex/values").GenericId<"patients"> | undefined;
    issuedAt?: number | undefined;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    status: "issued";
    patientId: import("convex/values").GenericId<"patients">;
    dentistId: import("convex/values").GenericId<"dentists">;
    totalAmount: number;
    invoiceNumber: string | number;
    paidAmount: number;
    refundedAmount: number;
} | undefined>;
export declare function cascadeDeleteVisit(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, visitId: Id<'visits'>, userId: Id<'users'>): Promise<void>;
export declare function handleVisitTerminalStatus(ctx: Pick<MutationCtx, 'db'>, clinicId: Id<'clinics'>, visitId: Id<'visits'>, status: 'completed' | 'cancelled' | 'no_show', userId: Id<'users'>, cancellationReason?: string): Promise<void>;
