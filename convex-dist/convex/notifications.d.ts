export declare const listMine: import("convex/server").RegisteredQuery<"public", {
    limit?: number | undefined;
    unreadOnly?: boolean | undefined;
}, Promise<{
    _id: import("convex/values").GenericId<"notifications">;
    _creationTime: number;
    metadata?: any;
    type: string;
    userId: import("convex/values").GenericId<"users">;
    createdAt: number;
    updatedAt: number;
    clinicId: import("convex/values").GenericId<"clinics"> | null;
    actorUserId: import("convex/values").GenericId<"users"> | null;
    title: string;
    body: string | null;
    actionUrl: string | null;
    entityType: string | null;
    entityId: string | null;
    groupKey: string | null;
    isRead: boolean;
    readAt: number | null;
}[]>>;
export declare const getUnreadCount: import("convex/server").RegisteredQuery<"public", {}, Promise<number>>;
export declare const markAsRead: import("convex/server").RegisteredMutation<"public", {
    notificationId: import("convex/values").GenericId<"notifications">;
}, Promise<{
    notificationId: import("convex/values").GenericId<"notifications">;
    isRead: boolean;
    readAt: number | null;
}>>;
export declare const markAllAsRead: import("convex/server").RegisteredMutation<"public", {}, Promise<{
    updatedCount: number;
}>>;
