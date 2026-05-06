export declare const listForInvoice: import("convex/server").RegisteredQuery<"public", {
    invoiceId: import("convex/values").GenericId<"invoices">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"paymentRefunds">;
    _creationTime: number;
    userId: import("convex/values").GenericId<"users">;
    createdAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    invoiceId: import("convex/values").GenericId<"invoices">;
    amount: number;
    paymentId: import("convex/values").GenericId<"payments">;
    reason: string;
    triggeredByEntity: string;
}[]>>;
