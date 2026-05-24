import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { action } from "./_generated/server";
import {
  clinicMutation,
  clinicQuery,
  type ClinicMutationCtx,
  type ClinicQueryCtx,
} from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import { PERMISSIONS } from "./lib/rbac/constants";
import { buildBugReportReplayKey } from "./lib/s3Keys";
import { presignPutObject, publicUrlForS3ObjectKey } from "./lib/s3";
import { now } from "./lib/time";
import {
  getInitialNotionSyncStatus,
  replayStoredContentTypeValidator,
} from "./model/bugReports/notion";

type ReplayUploadInputContentType =
  | "application/json"
  | "application/gzip"
  | "application/x-gzip";
type ReplayStoredContentType = NonNullable<
  Doc<"bugReports">["replayContentType"]
>;

interface BugReportDetailDto {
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
  organizationId: Id<"clinics">;
  reportedByUserId: Id<"users"> | null;
  userAgent: string;
  metadata: unknown | null;
}

interface ReplayBookmarkDto {
  id: Id<"bugReportReplayBookmarks">;
  offsetMs: number;
  title: string;
  description: string | null;
  createdAt: string;
}

const MAX_REPLAY_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_BOOKMARKS = 100;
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

function toBugReportDetail(report: Doc<"bugReports">): BugReportDetailDto {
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
    replayContentType: report.replayContentType ?? null,
    replaySizeBytes: report.replaySizeBytes ?? null,
    createdAt: iso(report.createdAt),
    updatedAt: iso(report.updatedAt),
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

async function requireBugReportById(
  ctx: Pick<ClinicQueryCtx, "db"> | Pick<ClinicMutationCtx, "db">,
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

function baseBugReportInsert(
  ctx: ClinicMutationCtx,
  args: {
    title: string;
    description?: string | null;
    currentUrl: string;
    userAgent: string;
    recordedAt: string;
    durationMs: number;
    metadata?: unknown;
  },
  timestamp: number,
  reporterEmail: string,
) {
  return {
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
    metadata: args.metadata,
    notionSyncStatus: getInitialNotionSyncStatus(),
    notionSyncAttempts: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

async function insertBugReportAndReturnDetail(
  ctx: ClinicMutationCtx,
  fields: Omit<Doc<"bugReports">, "_id" | "_creationTime">,
): Promise<BugReportDetailDto> {
  const bugReportId = await ctx.db.insert("bugReports", fields);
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
    const base = baseBugReportInsert(ctx, args, timestamp, reporterEmail);

    if (args.storageId === undefined) {
      return insertBugReportAndReturnDetail(ctx, {
        ...base,
        eventCount: clampNonNegativeInt(args.eventCount),
      });
    }

    const replay = validateClientReplayUploadArgs({
      replayContentType: args.replayContentType,
      replaySizeBytes: args.replaySizeBytes,
    });

    return insertBugReportAndReturnDetail(ctx, {
      ...base,
      eventCount: clampPositiveInt(args.eventCount, 1),
      replayStorageId: args.storageId,
      replayContentType: replay.contentType,
      replaySizeBytes: replay.size,
    });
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
      url: publicUrlForS3ObjectKey(report.replayStorageId),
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
