import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action } from "./_generated/server";
import {
  authedQuery,
  clinicMutation,
  clinicQuery,
  type AuthedQueryCtx,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  buildMeta,
  clampLimit,
  clampPage,
  listMetaValidator,
  type ListMeta,
} from "./lib/listing";
import { PERMISSIONS } from "./lib/rbac/constants";
import { buildBugReportReplayKey } from "./lib/s3Keys";
import { presignPutObject, publicUrlForS3ObjectKey } from "./lib/s3";
import { now } from "./model/clinical/common";
import { getInitialNotionSyncStatus } from "./model/bugReports/notion";
import { normalizeSearchTerm, searchTextIncludes } from "./model/searchText";

type ReplayUploadInputContentType =
  | "application/json"
  | "application/gzip"
  | "application/x-gzip";
type ReplayStoredContentType = NonNullable<
  Doc<"bugReports">["replayContentType"]
>;

interface BugReportSummaryDto {
  id: Id<"bugReports">;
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
  organizationId: Id<"clinics">;
  reportedByUserId: Id<"users"> | null;
  userAgent: string;
  metadata: unknown | null;
}

interface BugReportListResponse {
  data: BugReportSummaryDto[];
  meta: ListMeta;
}

interface ReplayBookmarkDto {
  id: Id<"bugReportReplayBookmarks">;
  offsetMs: number;
  title: string;
  description: string | null;
  createdAt: string;
}

interface SuperAdminBugReportListItem {
  id: Id<"bugReports">;
  organizationId: Id<"clinics">;
  organizationName: string;
  reportedByUserId: Id<"users"> | null;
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

const MAX_REPLAY_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_BOOKMARKS = 100;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const TITLE_MAX_LENGTH = 255;
const DESCRIPTION_MAX_LENGTH = 5000;
const BOOKMARK_TITLE_MAX_LENGTH = 255;
const BOOKMARK_DESCRIPTION_MAX_LENGTH = 2000;
const USER_AGENT_MAX_LENGTH = 2000;
const URL_MAX_LENGTH = 2000;
const FALLBACK_BUG_REPORT_TITLE = "Session replay";
const FALLBACK_BOOKMARK_TITLE = "Bookmark";

const replayUploadContentTypeValidator = v.union(
  v.literal("application/json"),
  v.literal("application/gzip"),
  v.literal("application/x-gzip"),
);

const replayStoredContentTypeValidator = v.union(
  v.literal("application/json"),
  v.literal("application/gzip"),
);

const bugReportSummaryValidator = v.object({
  id: v.id("bugReports"),
  title: v.string(),
  description: v.union(v.string(), v.null()),
  currentUrl: v.string(),
  reportedByName: v.string(),
  reportedByEmail: v.string(),
  recordedAt: v.string(),
  durationMs: v.number(),
  eventCount: v.number(),
  replayContentType: v.union(replayStoredContentTypeValidator, v.null()),
  replaySizeBytes: v.union(v.number(), v.null()),
  createdAt: v.string(),
  updatedAt: v.string(),
});

const bugReportDetailValidator = v.object({
  id: v.id("bugReports"),
  title: v.string(),
  description: v.union(v.string(), v.null()),
  currentUrl: v.string(),
  reportedByName: v.string(),
  reportedByEmail: v.string(),
  recordedAt: v.string(),
  durationMs: v.number(),
  eventCount: v.number(),
  replayContentType: v.union(replayStoredContentTypeValidator, v.null()),
  replaySizeBytes: v.union(v.number(), v.null()),
  createdAt: v.string(),
  updatedAt: v.string(),
  organizationId: v.id("clinics"),
  reportedByUserId: v.union(v.id("users"), v.null()),
  userAgent: v.string(),
  metadata: v.any(),
});

const bugReportListResponseValidator = v.object({
  data: v.array(bugReportSummaryValidator),
  meta: listMetaValidator,
});

const replayBookmarkValidator = v.object({
  id: v.id("bugReportReplayBookmarks"),
  offsetMs: v.number(),
  title: v.string(),
  description: v.union(v.string(), v.null()),
  createdAt: v.string(),
});

const replayUrlResponseValidator = v.object({
  url: v.union(v.string(), v.null()),
});

const replayBookmarkListResponseValidator = v.object({
  bookmarks: v.array(replayBookmarkValidator),
});

const replayBookmarkCreateResponseValidator = v.object({
  bookmark: replayBookmarkValidator,
});

const uploadUrlResponseValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
});

const bugReportPaginationValidator = v.object({
  page: v.number(),
  limit: v.number(),
  total: v.number(),
  totalPages: v.number(),
});

const superAdminBugReportListItemValidator = v.object({
  id: v.id("bugReports"),
  organizationId: v.id("clinics"),
  organizationName: v.string(),
  reportedByUserId: v.union(v.id("users"), v.null()),
  reportedByName: v.string(),
  reportedByEmail: v.string(),
  title: v.string(),
  currentUrl: v.string(),
  recordedAt: v.string(),
  durationMs: v.number(),
  eventCount: v.number(),
  replaySizeBytes: v.number(),
  createdAt: v.string(),
});

const superAdminBugReportListResponseValidator = v.object({
  data: v.array(superAdminBugReportListItemValidator),
  pagination: bugReportPaginationValidator,
});

const superAdminBugReportDetailValidator = v.object({
  id: v.id("bugReports"),
  title: v.string(),
  description: v.union(v.string(), v.null()),
  currentUrl: v.string(),
  reportedByName: v.string(),
  reportedByEmail: v.string(),
  recordedAt: v.string(),
  durationMs: v.number(),
  eventCount: v.number(),
  replayContentType: v.union(replayStoredContentTypeValidator, v.null()),
  replaySizeBytes: v.union(v.number(), v.null()),
  createdAt: v.string(),
  updatedAt: v.string(),
  organizationId: v.id("clinics"),
  reportedByUserId: v.union(v.id("users"), v.null()),
  userAgent: v.string(),
  metadata: v.any(),
  organizationName: v.string(),
  replayUrl: v.string(),
});

function iso(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

function clampString(
  value: string | undefined | null,
  maxLength: number,
  fallback: string,
): string {
  const trimmed = value?.trim() ?? "";
  if (trimmed.length === 0) {
    return fallback;
  }

  return trimmed.slice(0, maxLength);
}

function optionalString(
  value: string | undefined | null,
  maxLength: number,
): string | undefined {
  const trimmed = value?.trim() ?? "";
  if (trimmed.length === 0) {
    return undefined;
  }

  return trimmed.slice(0, maxLength);
}

function clampPositiveInt(value: number | undefined, minimum: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return minimum;
  }

  return Math.max(minimum, Math.trunc(value));
}

function clampNonNegativeInt(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.trunc(value));
}

function normalizeSearch(value: string | undefined): string | null {
  return normalizeSearchTerm(value);
}

function parseRecordedAt(input: string): number {
  const parsed = Date.parse(input);
  return Number.isFinite(parsed) ? parsed : now();
}

function normalizeReplayContentType(
  contentType: string | undefined | null,
): ReplayStoredContentType | null {
  const normalized = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";

  if (normalized === "application/json") {
    return "application/json";
  }
  if (
    normalized === "application/gzip" ||
    normalized === "application/x-gzip"
  ) {
    return "application/gzip";
  }

  return null;
}

function replayFieldsFromDoc(report: Doc<"bugReports">): {
  replayContentType: ReplayStoredContentType | null;
  replaySizeBytes: number | null;
} {
  return {
    replayContentType: report.replayContentType ?? null,
    replaySizeBytes:
      report.replaySizeBytes !== undefined ? report.replaySizeBytes : null,
  };
}

function buildPagination(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / Math.max(1, limit))),
  };
}

function matchesReportSearch(
  report: Doc<"bugReports">,
  search: string | null,
): boolean {
  if (!search) {
    return true;
  }

  return searchTextIncludes(
    [
      report.title,
      report.description ?? "",
      report.currentUrl,
      report.reportedByName,
      report.reportedByEmail,
    ].join(" "),
    search,
  );
}

function deriveReporterName(user: Doc<"users">): string {
  const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const displayName = user.name?.trim();
  if (displayName && displayName.length > 0) {
    return displayName;
  }

  const email = user.email?.trim();
  if (email && email.length > 0) {
    return email;
  }

  return "Unknown user";
}

function toBugReportSummary(report: Doc<"bugReports">): BugReportSummaryDto {
  const replay = replayFieldsFromDoc(report);
  return {
    id: report._id,
    title: report.title,
    description: report.description ?? null,
    currentUrl: report.currentUrl,
    reportedByName: report.reportedByName,
    reportedByEmail: report.reportedByEmail,
    recordedAt: iso(report.recordedAt),
    durationMs: report.durationMs,
    eventCount: report.eventCount,
    replayContentType: replay.replayContentType,
    replaySizeBytes: replay.replaySizeBytes,
    createdAt: iso(report.createdAt),
    updatedAt: iso(report.updatedAt),
  };
}

function toBugReportDetail(report: Doc<"bugReports">): BugReportDetailDto {
  return {
    ...toBugReportSummary(report),
    organizationId: report.clinicId,
    reportedByUserId: report.reportedByUserId ?? null,
    userAgent: report.userAgent,
    metadata: report.metadata ?? null,
  };
}

function toReplayBookmark(
  bookmark: Doc<"bugReportReplayBookmarks">,
): ReplayBookmarkDto {
  return {
    id: bookmark._id,
    offsetMs: bookmark.offsetMs,
    title: bookmark.title,
    description: bookmark.description ?? null,
    createdAt: iso(bookmark.createdAt),
  };
}

function assertSuperAdmin(ctx: {
  currentUser: { isSuperAdmin?: boolean };
}): void {
  if (!ctx.currentUser.isSuperAdmin) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }
}

async function requireBugReportById(
  ctx:
    | Pick<ClinicQueryCtx, "db">
    | Pick<ClinicMutationCtx, "db">
    | Pick<AuthedQueryCtx, "db">
    | { db: ClinicQueryCtx["db"] },
  bugReportId: Id<"bugReports">,
): Promise<Doc<"bugReports">> {
  const report = await ctx.db.get(bugReportId);
  if (!report) {
    throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
  }

  return report;
}

async function requireClinicBugReport(
  ctx:
    | Pick<ClinicQueryCtx, "db" | "clinicId">
    | Pick<ClinicMutationCtx, "db" | "clinicId">,
  bugReportId: Id<"bugReports">,
): Promise<Doc<"bugReports">> {
  const report = await requireBugReportById(ctx, bugReportId);
  if (report.clinicId !== ctx.clinicId) {
    throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
  }

  return report;
}

function validateClientReplayUploadArgs(args: {
  replayContentType?: ReplayUploadInputContentType;
  replaySizeBytes?: number;
}): { contentType: ReplayStoredContentType; size: number } {
  const contentType = normalizeReplayContentType(args.replayContentType);
  if (!contentType) {
    throw new AppError(ERROR_CODES.INVALID_FILE_TYPE);
  }

  const size =
    args.replaySizeBytes !== undefined
      ? Math.max(0, Math.trunc(args.replaySizeBytes))
      : 0;
  if (size <= 0 || size > MAX_REPLAY_SIZE_BYTES) {
    throw new AppError(ERROR_CODES.FILE_TOO_LARGE);
  }

  return { contentType, size };
}

function replayUrlForStorageKey(key: string | undefined | null): string | null {
  if (!key) {
    return null;
  }

  return publicUrlForS3ObjectKey(key);
}

async function getClinicName(
  ctx: Pick<AuthedQueryCtx, "db">,
  clinicId: Id<"clinics">,
): Promise<string> {
  const clinic = await ctx.db.get(clinicId);
  return clinic?.name ?? "Unknown clinic";
}

export const generateUploadUrl = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    contentType: replayUploadContentTypeValidator,
  },
  returns: uploadUrlResponseValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    const { clinicId } = await ctx.runQuery(
      internal.internal.actionContext.requireClinicPermissionForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: args.clinicId,
        permission: PERMISSIONS.DASHBOARD_READ,
      },
    );

    const normalizedType = normalizeReplayContentType(args.contentType);
    if (!normalizedType) {
      throw new AppError(ERROR_CODES.INVALID_FILE_TYPE);
    }

    const key = buildBugReportReplayKey(clinicId);
    const uploadUrl = await presignPutObject({
      key,
      contentType: args.contentType,
    });

    return { uploadUrl, storageId: key };
  },
});

export const create = clinicMutation({
  args: {
    title: v.string(),
    description: v.optional(v.union(v.string(), v.null())),
    currentUrl: v.string(),
    userAgent: v.string(),
    recordedAt: v.string(),
    durationMs: v.number(),
    eventCount: v.number(),
    storageId: v.optional(v.string()),
    replayContentType: v.optional(replayUploadContentTypeValidator),
    replaySizeBytes: v.optional(v.number()),
    metadata: v.optional(v.any()),
  },
  returns: bugReportDetailValidator,
  handler: async (ctx, args): Promise<BugReportDetailDto> => {
    const reporterEmail = ctx.currentUser.email?.trim();
    if (!reporterEmail) {
      throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
    }

    const timestamp = now();

    if (args.storageId === undefined) {
      const bugReportId = await ctx.db.insert("bugReports", {
        clinicId: ctx.clinicId,
        reportedByUserId: ctx.userId,
        reportedByName: deriveReporterName(ctx.currentUser),
        reportedByEmail: reporterEmail,
        title: clampString(
          args.title,
          TITLE_MAX_LENGTH,
          FALLBACK_BUG_REPORT_TITLE,
        ),
        description: optionalString(args.description, DESCRIPTION_MAX_LENGTH),
        currentUrl: clampString(args.currentUrl, URL_MAX_LENGTH, "about:blank"),
        userAgent: clampString(
          args.userAgent,
          USER_AGENT_MAX_LENGTH,
          "Unknown agent",
        ),
        recordedAt: parseRecordedAt(args.recordedAt),
        durationMs: clampNonNegativeInt(args.durationMs),
        eventCount: clampNonNegativeInt(args.eventCount),
        metadata: args.metadata,
        notionSyncStatus: getInitialNotionSyncStatus(),
        notionSyncAttempts: 0,
        createdAt: timestamp,
        updatedAt: timestamp,
      });

      const created = await ctx.db.get(bugReportId);
      if (!created) {
        throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
      }

      if (created.notionSyncStatus === "pending") {
        await ctx.scheduler.runAfter(
          0,
          internal.internal.bugReports.syncBugReportToNotion,
          { bugReportId },
        );
      }

      return toBugReportDetail(created);
    }

    const replay = validateClientReplayUploadArgs({
      replayContentType: args.replayContentType,
      replaySizeBytes: args.replaySizeBytes,
    });

    const bugReportId = await ctx.db.insert("bugReports", {
      clinicId: ctx.clinicId,
      reportedByUserId: ctx.userId,
      reportedByName: deriveReporterName(ctx.currentUser),
      reportedByEmail: reporterEmail,
      title: clampString(
        args.title,
        TITLE_MAX_LENGTH,
        FALLBACK_BUG_REPORT_TITLE,
      ),
      description: optionalString(args.description, DESCRIPTION_MAX_LENGTH),
      currentUrl: clampString(args.currentUrl, URL_MAX_LENGTH, "about:blank"),
      userAgent: clampString(
        args.userAgent,
        USER_AGENT_MAX_LENGTH,
        "Unknown agent",
      ),
      recordedAt: parseRecordedAt(args.recordedAt),
      durationMs: clampNonNegativeInt(args.durationMs),
      eventCount: clampPositiveInt(args.eventCount, 1),
      replayStorageId: args.storageId,
      replayContentType: replay.contentType,
      replaySizeBytes: replay.size,
      metadata: args.metadata,
      notionSyncStatus: getInitialNotionSyncStatus(),
      notionSyncAttempts: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    const created = await ctx.db.get(bugReportId);
    if (!created) {
      throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
    }

    if (created.notionSyncStatus === "pending") {
      await ctx.scheduler.runAfter(
        0,
        internal.internal.bugReports.syncBugReportToNotion,
        { bugReportId },
      );
    }

    return toBugReportDetail(created);
  },
});

export const list = clinicQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
  },
  returns: bugReportListResponseValidator,
  handler: async (ctx, args): Promise<BugReportListResponse> => {
    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const search = normalizeSearch(args.search);
    const rows = await ctx.db
      .query("bugReports")
      .withIndex("by_clinic_and_created_at", (q) =>
        q.eq("clinicId", ctx.clinicId),
      )
      .order("desc")
      .collect();

    const filtered = rows.filter((row) => matchesReportSearch(row, search));
    const offset = (page - 1) * limit;

    return {
      data: filtered.slice(offset, offset + limit).map(toBugReportSummary),
      meta: buildMeta(filtered.length, page, limit),
    };
  },
});

export const get = clinicQuery({
  args: {
    bugReportId: v.id("bugReports"),
  },
  returns: bugReportDetailValidator,
  handler: async (ctx, args): Promise<BugReportDetailDto> => {
    const report = await requireClinicBugReport(ctx, args.bugReportId);
    return toBugReportDetail(report);
  },
});

export const getReplayUrl = clinicQuery({
  args: {
    bugReportId: v.id("bugReports"),
  },
  returns: replayUrlResponseValidator,
  handler: async (ctx, args): Promise<{ url: string | null }> => {
    const report = await requireClinicBugReport(ctx, args.bugReportId);
    if (!report.replayStorageId) {
      return { url: null };
    }

    return {
      url: replayUrlForStorageKey(report.replayStorageId),
    };
  },
});

export const listReplayBookmarks = clinicQuery({
  args: {
    bugReportId: v.id("bugReports"),
  },
  returns: replayBookmarkListResponseValidator,
  handler: async (ctx, args) => {
    await requireClinicBugReport(ctx, args.bugReportId);
    const rows = await ctx.db
      .query("bugReportReplayBookmarks")
      .withIndex("by_bug_report_and_created_at", (q) =>
        q.eq("bugReportId", args.bugReportId),
      )
      .collect();

    const bookmarks = [...rows]
      .sort((left, right) => left.offsetMs - right.offsetMs)
      .map(toReplayBookmark);

    return { bookmarks };
  },
});

export const createReplayBookmark = clinicMutation({
  args: {
    bugReportId: v.id("bugReports"),
    offsetMs: v.number(),
    title: v.string(),
    description: v.optional(v.union(v.string(), v.null())),
  },
  returns: replayBookmarkCreateResponseValidator,
  handler: async (ctx, args) => {
    const report = await requireClinicBugReport(ctx, args.bugReportId);
    const offsetMs = clampNonNegativeInt(args.offsetMs);
    if (offsetMs > report.durationMs) {
      throw new AppError(ERROR_CODES.BUG_REPORT_BOOKMARK_OFFSET_INVALID);
    }

    const existing = await ctx.db
      .query("bugReportReplayBookmarks")
      .withIndex("by_clinic_and_bug_report", (q) =>
        q.eq("clinicId", ctx.clinicId).eq("bugReportId", report._id),
      )
      .collect();

    if (existing.length >= MAX_BOOKMARKS) {
      throw new AppError(ERROR_CODES.BUG_REPORT_BOOKMARK_LIMIT_REACHED);
    }

    const bookmarkId = await ctx.db.insert("bugReportReplayBookmarks", {
      clinicId: ctx.clinicId,
      bugReportId: report._id,
      createdByUserId: ctx.userId,
      offsetMs,
      title: clampString(
        args.title,
        BOOKMARK_TITLE_MAX_LENGTH,
        FALLBACK_BOOKMARK_TITLE,
      ),
      description: optionalString(
        args.description,
        BOOKMARK_DESCRIPTION_MAX_LENGTH,
      ),
      createdAt: now(),
    });

    const bookmark = await ctx.db.get(bookmarkId);
    if (!bookmark) {
      throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
    }

    return { bookmark: toReplayBookmark(bookmark) };
  },
});

export const adminList = authedQuery({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    organizationId: v.optional(v.id("clinics")),
    reportedByUserId: v.optional(v.id("users")),
  },
  returns: superAdminBugReportListResponseValidator,
  handler: async (ctx, args): Promise<SuperAdminBugReportListResponse> => {
    assertSuperAdmin(ctx);

    const page = clampPage(args.page);
    const limit = clampLimit(args.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const search = normalizeSearch(args.search);
    const rows = args.organizationId
      ? await ctx.db
          .query("bugReports")
          .withIndex("by_clinic_and_created_at", (q) =>
            q.eq("clinicId", args.organizationId!),
          )
          .order("desc")
          .collect()
      : await ctx.db
          .query("bugReports")
          .withIndex("by_created_at")
          .order("desc")
          .collect();

    const matching = rows.filter((row) => {
      if (
        args.reportedByUserId &&
        row.reportedByUserId !== args.reportedByUserId
      ) {
        return false;
      }

      return matchesReportSearch(row, search);
    });

    const clinicNameCache = new Map<Id<"clinics">, string>();
    const hydrated = await Promise.all(
      matching.map(async (row) => {
        const cached = clinicNameCache.get(row.clinicId);
        const organizationName =
          cached ?? (await getClinicName(ctx, row.clinicId));
        clinicNameCache.set(row.clinicId, organizationName);

        return {
          id: row._id,
          organizationId: row.clinicId,
          organizationName,
          reportedByUserId: row.reportedByUserId ?? null,
          reportedByName: row.reportedByName,
          reportedByEmail: row.reportedByEmail,
          title: row.title,
          currentUrl: row.currentUrl,
          recordedAt: iso(row.recordedAt),
          durationMs: row.durationMs,
          eventCount: row.eventCount,
          replaySizeBytes: row.replaySizeBytes ?? 0,
          createdAt: iso(row.createdAt),
        };
      }),
    );

    const offset = (page - 1) * limit;

    return {
      data: hydrated.slice(offset, offset + limit),
      pagination: buildPagination(hydrated.length, page, limit),
    };
  },
});

export const adminGet = authedQuery({
  args: {
    bugReportId: v.id("bugReports"),
  },
  returns: superAdminBugReportDetailValidator,
  handler: async (ctx, args): Promise<SuperAdminBugReportDetail> => {
    assertSuperAdmin(ctx);

    const report = await requireBugReportById(ctx, args.bugReportId);
    const replayUrl =
      report.replayStorageId !== undefined
        ? (replayUrlForStorageKey(report.replayStorageId) ?? "")
        : "";
    return {
      ...toBugReportDetail(report),
      organizationName: await getClinicName(ctx, report.clinicId),
      replayUrl,
    };
  },
});
