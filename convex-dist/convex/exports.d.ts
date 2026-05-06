import type { Doc, Id } from './_generated/dataModel';
export interface ExportJobDto {
    id: Id<'exportJobs'>;
    organizationId: Id<'clinics'>;
    createdByUserId: Id<'users'>;
    createdByName: string | null;
    entityType: Doc<'exportJobs'>['entityType'];
    format: Doc<'exportJobs'>['format'];
    status: Doc<'exportJobs'>['status'];
    duration: Doc<'exportJobs'>['duration'];
    branchId: string | null;
    branchName: string | null;
    fileName: string | null;
    fileSizeBytes: number | null;
    rowCount: number;
    errorMessage: string | null;
    startedAt: string | null;
    finishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}
export declare const list: import("convex/server").RegisteredQuery<"public", {
    filter?: string | undefined;
    status?: "cancelled" | "completed" | "pending" | "processing" | "failed" | undefined;
    entityType?: "payments" | "invoices" | "expenses" | undefined;
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    data: ExportJobDto[];
    meta: import("./lib/listing").ListMeta;
}>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<ExportJobDto>>;
export declare const getDownloadUrl: import("convex/server").RegisteredQuery<"public", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    url: string;
    fileName: string;
    contentType: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    branchId?: string | undefined;
    filtersJson?: string | undefined;
    search?: string | undefined;
    entityType: "payments" | "invoices" | "expenses";
    duration: "last_day" | "last_week" | "last_month" | "last_year" | "all_time";
    format: "csv" | "xlsx";
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<ExportJobDto>>;
export declare const cancel: import("convex/server").RegisteredMutation<"public", {
    exportJobId: import("convex/values").GenericId<"exportJobs">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<ExportJobDto>>;
