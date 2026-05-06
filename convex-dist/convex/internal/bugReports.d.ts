export declare const getNotionSyncPayload: import("convex/server").RegisteredQuery<"internal", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<{
    report: {
        _id: import("convex/values").GenericId<"bugReports">;
        _creationTime: number;
        description?: string | undefined;
        metadata?: any;
        replayStorageId?: import("convex/values").GenericId<"_storage"> | undefined;
        replayContentType?: "application/json" | "application/gzip" | undefined;
        replaySizeBytes?: number | undefined;
        notionPageId?: string | undefined;
        notionPageUrl?: string | undefined;
        notionSyncedAt?: number | undefined;
        notionLastAttemptAt?: number | undefined;
        notionSyncError?: string | undefined;
        createdAt: number;
        updatedAt: number;
        clinicId: import("convex/values").GenericId<"clinics">;
        title: string;
        notionSyncStatus: "pending" | "failed" | "syncing" | "synced" | "skipped";
        reportedByUserId: import("convex/values").GenericId<"users">;
        reportedByName: string;
        reportedByEmail: string;
        currentUrl: string;
        userAgent: string;
        recordedAt: number;
        durationMs: number;
        eventCount: number;
        notionSyncAttempts: number;
    };
    clinicName: string;
}>>;
export declare const markNotionSyncing: import("convex/server").RegisteredMutation<"internal", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<{
    shouldContinue: boolean;
    attempts: number;
}>>;
export declare const markNotionSyncSkipped: import("convex/server").RegisteredMutation<"internal", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<boolean>>;
export declare const markNotionSyncSuccess: import("convex/server").RegisteredMutation<"internal", {
    notionPageId: string;
    notionPageUrl: string;
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<boolean>>;
export declare const markNotionSyncFailure: import("convex/server").RegisteredMutation<"internal", {
    errorMessage: string;
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<boolean>>;
export declare const syncBugReportToNotion: import("convex/server").RegisteredAction<"internal", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<void>>;
