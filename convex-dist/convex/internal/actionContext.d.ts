import type { Id } from "../_generated/dataModel";
export declare const requireClinicPermissionForAction: import("convex/server").RegisteredQuery<"internal", {
    authSessionId?: import("convex/values").GenericId<"authSessions"> | null | undefined;
    clinicIdArg?: import("convex/values").GenericId<"clinics"> | undefined;
    userId: import("convex/values").GenericId<"users">;
    permission: string;
}, Promise<{
    clinicId: Id<"clinics">;
    isOwner: boolean;
}>>;
export declare const requirePatientAttachmentCreateAccess: import("convex/server").RegisteredQuery<"internal", {
    authSessionId?: import("convex/values").GenericId<"authSessions"> | null | undefined;
    clinicIdArg?: import("convex/values").GenericId<"clinics"> | undefined;
    userId: import("convex/values").GenericId<"users">;
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<{
    clinicId: Id<"clinics">;
}>>;
export declare const requirePatientUpdateAccessForAction: import("convex/server").RegisteredQuery<"internal", {
    authSessionId?: import("convex/values").GenericId<"authSessions"> | null | undefined;
    clinicIdArg?: import("convex/values").GenericId<"clinics"> | undefined;
    userId: import("convex/values").GenericId<"users">;
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<{
    clinicId: Id<"clinics">;
}>>;
export declare const requireStockUploadAccess: import("convex/server").RegisteredQuery<"internal", {
    authSessionId?: import("convex/values").GenericId<"authSessions"> | null | undefined;
    clinicIdArg?: import("convex/values").GenericId<"clinics"> | undefined;
    userId: import("convex/values").GenericId<"users">;
}, Promise<{
    clinicId: Id<"clinics">;
}>>;
