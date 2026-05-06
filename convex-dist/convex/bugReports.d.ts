import type { Doc, Id } from './_generated/dataModel';
import { type ListMeta } from './lib/listing';
type ReplayStoredContentType = NonNullable<Doc<'bugReports'>['replayContentType']>;
interface BugReportSummaryDto {
    id: Id<'bugReports'>;
    title: string;
    description: string | null;
    currentUrl: string;
    reportedByName: string;
    reportedByEmail: string;
    recordedAt: string;
    durationMs: number;
    eventCount: number;
    replayContentType: ReplayStoredContentType | null;
    replaySizeBytes: number | null;
    createdAt: string;
    updatedAt: string;
}
interface BugReportDetailDto extends BugReportSummaryDto {
    organizationId: Id<'clinics'>;
    reportedByUserId: Id<'users'> | null;
    userAgent: string;
    metadata: unknown | null;
}
interface BugReportListResponse {
    data: BugReportSummaryDto[];
    meta: ListMeta;
}
interface ReplayBookmarkDto {
    id: Id<'bugReportReplayBookmarks'>;
    offsetMs: number;
    title: string;
    description: string | null;
    createdAt: string;
}
interface SuperAdminBugReportListItem {
    id: Id<'bugReports'>;
    organizationId: Id<'clinics'>;
    organizationName: string;
    reportedByUserId: Id<'users'> | null;
    reportedByName: string;
    reportedByEmail: string;
    title: string;
    currentUrl: string;
    recordedAt: string;
    durationMs: number;
    eventCount: number;
    replaySizeBytes: number;
    createdAt: string;
}
interface SuperAdminBugReportListResponse {
    data: SuperAdminBugReportListItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
interface SuperAdminBugReportDetail extends BugReportDetailDto {
    organizationName: string;
    replayUrl: string;
}
export declare const generateUploadUrl: import("convex/server").RegisteredMutation<"public", {
    contentType?: "application/json" | "application/gzip" | "application/x-gzip" | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    uploadUrl: string;
}>>;
export declare const create: import("convex/server").RegisteredMutation<"public", {
    description?: string | null | undefined;
    metadata?: any;
    storageId?: import("convex/values").GenericId<"_storage"> | undefined;
    replayContentType?: "application/json" | "application/gzip" | "application/x-gzip" | undefined;
    replaySizeBytes?: number | undefined;
    title: string;
    currentUrl: string;
    userAgent: string;
    recordedAt: string;
    durationMs: number;
    eventCount: number;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<BugReportDetailDto>>;
export declare const list: import("convex/server").RegisteredQuery<"public", {
    search?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<BugReportListResponse>>;
export declare const get: import("convex/server").RegisteredQuery<"public", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<BugReportDetailDto>>;
export declare const getReplayUrl: import("convex/server").RegisteredQuery<"public", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    url: string | null;
}>>;
export declare const listReplayBookmarks: import("convex/server").RegisteredQuery<"public", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    bookmarks: ReplayBookmarkDto[];
}>>;
export declare const createReplayBookmark: import("convex/server").RegisteredMutation<"public", {
    description?: string | null | undefined;
    title: string;
    bugReportId: import("convex/values").GenericId<"bugReports">;
    offsetMs: number;
    clinicId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<{
    bookmark: ReplayBookmarkDto;
}>>;
export declare const adminList: import("convex/server").RegisteredQuery<"public", {
    search?: string | undefined;
    reportedByUserId?: import("convex/values").GenericId<"users"> | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    organizationId?: import("convex/values").GenericId<"clinics"> | undefined;
}, Promise<SuperAdminBugReportListResponse>>;
export declare const adminGet: import("convex/server").RegisteredQuery<"public", {
    bugReportId: import("convex/values").GenericId<"bugReports">;
}, Promise<SuperAdminBugReportDetail>>;
export {};
