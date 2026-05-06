export declare const grantSuperAdminByEmail: import("convex/server").RegisteredMutation<"internal", {
    email: string;
}, Promise<{
    userId: import("convex/values").GenericId<"users">;
    email: string;
    wasSuperAdmin: boolean;
    isSuperAdmin: boolean;
}>>;
export declare const resetAccountTrialsForCurrentOwners: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    ownersReset: number;
    totalClinics: number;
    resetSubscriptions: number;
    preservedPaidSubscriptions: number;
}>>;
export declare const backfillClinicBranches: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    totalClinics: number;
    seeded: number;
    skipped: number;
}>>;
export declare const backfillBranchPublicIds: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    totalBranches: number;
    updated: number;
    skipped: number;
}>>;
export declare const backfillInvoiceNumbersAsStrings: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    totalInvoices: number;
    updated: number;
}>>;
export declare const backfillOwnerDentists: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    totalClinics: number;
    seeded: number;
    skippedAlreadyDentist: number;
    skippedNoMember: number;
    skippedInactiveMember: number;
}>>;
export declare const normalizeInvoiceStatuses: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    totalInvoices: number;
    upgradedDrafts: number;
    normalizedCancelled: number;
}>>;
/** Strip legacy sku/category/vendor from stockItems. Deploy and run once while schema still lists those fields as optional, then remove them from schema and deploy again. */
export declare const stripStockItemCatalogMetadata: import("convex/server").RegisteredMutation<"internal", {}, Promise<{
    total: number;
    updated: number;
}>>;
