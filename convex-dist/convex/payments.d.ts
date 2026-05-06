import type { Id } from './_generated/dataModel';
export declare const listForInvoice: import("convex/server").RegisteredQuery<"public", {
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"payments">;
    _creationTime: number;
    notes?: string | undefined;
    createdAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    method: "cash" | "card" | "bank_transfer" | "credit";
    invoiceId: import("convex/values").GenericId<"invoices">;
    paidByPatientId: import("convex/values").GenericId<"patients">;
    paidByPatientNameSnapshot: string;
    amount: number;
    effectiveAmount: number;
    paidAt: number;
    createdBy: import("convex/values").GenericId<"users">;
}[]>>;
export declare const listPageForInvoice: import("convex/server").RegisteredQuery<"public", {
    invoiceId: import("convex/values").GenericId<"invoices">;
    paginationOpts: {
        id?: number;
        endCursor?: string | null;
        maximumRowsRead?: number;
        maximumBytesRead?: number;
        numItems: number;
        cursor: string | null;
    };
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<import("convex/server").PaginationResult<{
    _id: import("convex/values").GenericId<"payments">;
    _creationTime: number;
    notes?: string | undefined;
    createdAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    method: "cash" | "card" | "bank_transfer" | "credit";
    invoiceId: import("convex/values").GenericId<"invoices">;
    paidByPatientId: import("convex/values").GenericId<"patients">;
    paidByPatientNameSnapshot: string;
    amount: number;
    effectiveAmount: number;
    paidAt: number;
    createdBy: import("convex/values").GenericId<"users">;
}>>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    notes?: string | undefined;
    paidAt?: number | undefined;
    method: "cash" | "card" | "bank_transfer" | "credit";
    invoiceId: import("convex/values").GenericId<"invoices">;
    paidByPatientId: import("convex/values").GenericId<"patients">;
    amount: number;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    paymentId: Id<"payments">;
}>>;
export declare const createSplit: import("convex/server").RegisteredMutation<"public", {
    entries: {
        notes?: string | undefined;
        paidAt?: number | undefined;
        method: "cash" | "card" | "bank_transfer" | "credit";
        amount: number;
    }[];
    invoiceId: import("convex/values").GenericId<"invoices">;
    paidByPatientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    paymentIds: Id<"payments">[];
}>>;
export declare const update: import("convex/server").RegisteredMutation<"public", {
    amount: number;
    paymentId: import("convex/values").GenericId<"payments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    paymentId: import("convex/values").GenericId<"payments">;
}>>;
export declare const remove: import("convex/server").RegisteredMutation<"public", {
    paymentId: import("convex/values").GenericId<"payments">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    paymentId: import("convex/values").GenericId<"payments">;
}>>;
