export declare const getGoogleAccountUserId: import("convex/server").RegisteredQuery<"internal", {
    accountId: string;
}, Promise<import("convex/values").GenericId<"users"> | null>>;
export declare const finalizeGoogleAvatarImport: import("convex/server").RegisteredMutation<"internal", {
    userId: import("convex/values").GenericId<"users">;
    imageStorageId: string;
}, Promise<boolean>>;
export declare const importGoogleAvatar: import("convex/server").RegisteredAction<"internal", {
    userId: import("convex/values").GenericId<"users">;
    pictureUrl: string;
}, Promise<null>>;
