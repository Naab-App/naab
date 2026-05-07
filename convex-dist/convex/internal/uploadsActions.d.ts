export declare const getUserImageStorageKey: import("convex/server").RegisteredQuery<"internal", {
    userId: import("convex/values").GenericId<"users">;
}, Promise<string | null>>;
export declare const applyUserAvatar: import("convex/server").RegisteredMutation<"internal", {
    userId: import("convex/values").GenericId<"users">;
    image: string;
    imageStorageId: string;
}, Promise<void>>;
export declare const clearUserAvatar: import("convex/server").RegisteredMutation<"internal", {
    userId: import("convex/values").GenericId<"users">;
}, Promise<void>>;
export declare const getClinicForPatch: import("convex/server").RegisteredQuery<"internal", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<{
    logoStorageId: string | undefined;
} | null>>;
export declare const applyClinicLogo: import("convex/server").RegisteredMutation<"internal", {
    clinicId: import("convex/values").GenericId<"clinics">;
    logo: string;
    logoStorageId: string;
}, Promise<void>>;
export declare const clearClinicLogo: import("convex/server").RegisteredMutation<"internal", {
    clinicId: import("convex/values").GenericId<"clinics">;
}, Promise<void>>;
export declare const getPatientForPatch: import("convex/server").RegisteredQuery<"internal", {
    clinicId: import("convex/values").GenericId<"clinics">;
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<{
    photoStorageId: string | undefined;
} | null>>;
export declare const applyPatientPhoto: import("convex/server").RegisteredMutation<"internal", {
    photoUrl: string;
    photoStorageId: string;
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<void>>;
export declare const clearPatientPhoto: import("convex/server").RegisteredMutation<"internal", {
    patientId: import("convex/values").GenericId<"patients">;
}, Promise<void>>;
