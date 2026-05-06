export declare const listForPatient: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"patientLedger">;
    _creationTime: number;
    createdBy?: import("convex/values").GenericId<"users"> | undefined;
    type: "payment_credit" | "refund_credit" | "manual_adjustment";
    createdAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    amount: number;
    balanceAfter: number;
    refType: string;
    refId: string;
}[]>>;
export declare const listPageForPatient: import("convex/server").RegisteredQuery<"public", {
    patientId: import("convex/values").GenericId<"patients">;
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
    _id: import("convex/values").GenericId<"patientLedger">;
    _creationTime: number;
    createdBy?: import("convex/values").GenericId<"users"> | undefined;
    type: "payment_credit" | "refund_credit" | "manual_adjustment";
    createdAt: number;
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
    amount: number;
    balanceAfter: number;
    refType: string;
    refId: string;
}>>>;
