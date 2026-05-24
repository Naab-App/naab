import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import {
  buildNotionBugReportPagePayload,
  buildNotionErrorMessage,
  buildReplayPageUrl,
  getRequiredNotionEnv,
  readNotionBugReportsEnv,
} from "../model/bugReports/notion";
import {
  createNotionBugReportPage,
  findExistingNotionBugReportPage,
  findNotionUserIdForReporter,
} from "../model/bugReports/notionClient";

const MAX_NOTION_SYNC_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
  2 * 60 * 60 * 1000,
] as const;

async function requireBugReport(
  ctx: { db: { get: (id: Id<"bugReports">) => Promise<Doc<"bugReports"> | null> } },
  bugReportId: Id<"bugReports">,
): Promise<Doc<"bugReports">> {
  const report = await ctx.db.get(bugReportId);
  if (!report) {
    throw new AppError(ERROR_CODES.BUG_REPORT_NOT_FOUND);
  }

  return report;
}

export const getNotionSyncPayload = internalQuery({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => requireBugReport(ctx, args.bugReportId),
});

export const markNotionSyncing = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    if (
      report.notionSyncStatus === "synced" ||
      report.notionSyncAttempts >= MAX_NOTION_SYNC_ATTEMPTS
    ) {
      return { shouldContinue: false };
    }

    const timestamp = Date.now();
    await ctx.db.patch(report._id, {
      notionSyncStatus: "syncing",
      notionLastAttemptAt: timestamp,
      notionSyncAttempts: report.notionSyncAttempts + 1,
      notionSyncError: undefined,
      updatedAt: timestamp,
    });

    return { shouldContinue: true };
  },
});

export const markNotionSyncSkipped = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    if (report.notionSyncStatus === "synced") {
      return;
    }

    await ctx.db.patch(report._id, {
      notionSyncStatus: "skipped",
      notionSyncError: undefined,
      updatedAt: Date.now(),
    });
  },
});

export const markNotionSyncSuccess = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
    notionPageId: v.string(),
    notionPageUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    const timestamp = Date.now();

    await ctx.db.patch(report._id, {
      notionSyncStatus: "synced",
      notionPageId: args.notionPageId,
      notionPageUrl: args.notionPageUrl,
      notionSyncedAt: timestamp,
      notionSyncError: undefined,
      updatedAt: timestamp,
    });
  },
});

export const markNotionSyncFailure = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
    errorMessage: v.string(),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    if (report.notionSyncStatus === "synced") {
      return;
    }

    const timestamp = Date.now();
    const retryIndex = Math.max(0, report.notionSyncAttempts - 1);
    const retryDelayMs = RETRY_DELAYS_MS[retryIndex];

    await ctx.db.patch(report._id, {
      notionSyncStatus: "failed",
      notionSyncError: buildNotionErrorMessage(args.errorMessage),
      updatedAt: timestamp,
    });

    if (
      report.notionSyncAttempts < MAX_NOTION_SYNC_ATTEMPTS &&
      retryDelayMs !== undefined
    ) {
      await ctx.scheduler.runAfter(
        retryDelayMs,
        internal.internal.bugReports.syncBugReportToNotion,
        { bugReportId: args.bugReportId },
      );
    }
  },
});

export const syncBugReportToNotion = internalAction({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => {
    const envRead = readNotionBugReportsEnv();
    if (!envRead.enabled) {
      await ctx.runMutation(internal.internal.bugReports.markNotionSyncSkipped, {
        bugReportId: args.bugReportId,
      });

      return;
    }

    const begin = await ctx.runMutation(
      internal.internal.bugReports.markNotionSyncing,
      { bugReportId: args.bugReportId },
    );
    if (!begin.shouldContinue) {
      return;
    }

    try {
      const env = getRequiredNotionEnv();
      const replayUrl = buildReplayPageUrl(env.appUrl, args.bugReportId);
      const report = await ctx.runQuery(
        internal.internal.bugReports.getNotionSyncPayload,
        { bugReportId: args.bugReportId },
      );
      const existing = await findExistingNotionBugReportPage({
        token: env.token,
        databaseId: env.databaseId,
        replayUrl,
      });
      const qaReviewerNotionUserId = await findNotionUserIdForReporter({
        token: env.token,
        email: report.reportedByEmail,
        name: report.reportedByName,
      });
      const notionPage =
        existing ??
        (await createNotionBugReportPage({
          token: env.token,
          payload: buildNotionBugReportPagePayload(
            report,
            env,
            qaReviewerNotionUserId,
          ),
        }));

      await ctx.runMutation(internal.internal.bugReports.markNotionSyncSuccess, {
        bugReportId: args.bugReportId,
        notionPageId: notionPage.notionPageId,
        notionPageUrl: notionPage.notionPageUrl,
      });
    } catch (error) {
      const replayUrlFallback =
        envRead.appUrl && envRead.appUrl.length > 0
          ? ` Replay URL: ${buildReplayPageUrl(envRead.appUrl, args.bugReportId)}`
          : "";
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "Unknown Notion sync error";

      await ctx.runMutation(internal.internal.bugReports.markNotionSyncFailure, {
        bugReportId: args.bugReportId,
        errorMessage: `${errorMessage}${replayUrlFallback}`,
      });
    }
  },
});
