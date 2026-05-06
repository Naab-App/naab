export declare const getCurrentUser: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    _id: import("convex/values").GenericId<"users">;
    _creationTime: number;
    name?: string | undefined;
    image?: string | undefined;
    imageStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
    email?: string | undefined;
    emailVerificationTime?: number | undefined;
    phone?: string | undefined;
    phoneVerificationTime?: number | undefined;
    isAnonymous?: boolean | undefined;
    isSuperAdmin?: boolean | undefined;
    firstName?: string | undefined;
    lastName?: string | undefined;
    activeClinicId?: import("convex/values").GenericId<"clinics"> | undefined;
    lastSeenAt?: number | undefined;
    archivedAt?: number | undefined;
    archivedByUserId?: import("convex/values").GenericId<"users"> | undefined;
    archiveReason?: string | undefined;
} | null>>;
export declare const listCurrentUserAuthAccounts: import("convex/server").RegisteredQuery<"public", {}, Promise<{
    providerId: string;
    providerAccountId: string;
}[]>>;
export declare const touchLastSeen: import("convex/server").RegisteredMutation<"public", {}, Promise<{
    lastSeenAt: number;
}>>;
export declare const preparePasswordChangeOtp: import("convex/server").RegisteredMutation<"internal", {
    userId: import("convex/values").GenericId<"users">;
    currentPassword: string;
}, Promise<{
    email: string;
    code: string;
    expirationTime: number;
}>>;
export declare const requestPasswordChangeOtp: import("convex/server").RegisteredAction<"public", {
    currentPassword: string;
}, Promise<void>>;
export declare const confirmPasswordChange: import("convex/server").RegisteredMutation<"public", {
    code: string;
    newPassword: string;
}, Promise<void>>;
