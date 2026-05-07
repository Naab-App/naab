type ExportScalar = boolean | number | string | null;
type ExportRow = Record<string, ExportScalar>;
interface ExportColumn {
    key: string;
    header: string;
}
interface ExportDataset {
    columns: ExportColumn[];
    rows: ExportRow[];
    fileName: string;
}
export declare const getExportJobClinicId: import("convex/server").RegisteredQuery<"internal", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<import("convex/values").GenericId<"clinics"> | null>>;
export declare const markStatus: import("convex/server").RegisteredMutation<"internal", {
    errorMessage?: string | undefined;
    status: "cancelled" | "completed" | "pending" | "processing" | "failed";
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<void>>;
export declare const beginProcessing: import("convex/server").RegisteredMutation<"internal", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<boolean>>;
export declare const finalizeSuccess: import("convex/server").RegisteredMutation<"internal", {
    storageId: string;
    fileName: string;
    fileSizeBytes: number;
    rowCount: number;
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<boolean>>;
export declare const finalizeFailure: import("convex/server").RegisteredMutation<"internal", {
    errorMessage: string;
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<boolean>>;
export declare const getJobDataset: import("convex/server").RegisteredQuery<"internal", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<ExportDataset | null>>;
export declare const processExportJob: import("convex/server").RegisteredAction<"internal", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
}, Promise<void>>;
export {};
