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

const NOTION_VERSION = "2022-06-28";
const MAX_NOTION_SYNC_ATTEMPTS = 5;
const RETRY_DELAYS_MS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
  2 * 60 * 60 * 1000,
] as const;

type NotionPageSearchResult = {
  id?: unknown;
  url?: unknown;
};

type NotionQueryResponse = {
  results?: NotionPageSearchResult[];
};

type NotionCreatePageResponse = {
  id?: unknown;
  url?: unknown;
};

type NotionUser = {
  id?: unknown;
  name?: unknown;
  type?: unknown;
  person?: {
    email?: unknown;
  };
};

type NotionListUsersResponse = {
  results?: NotionUser[];
  has_more?: unknown;
  next_cursor?: unknown;
};

function notionHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "Notion-Version": NOTION_VERSION,
  };
}

function getNotionPageData(page: NotionPageSearchResult | NotionCreatePageResponse) {
  if (typeof page.id !== "string" || typeof page.url !== "string") {
    throw new Error("Notion response did not include a page id and URL");
  }

  return {
    notionPageId: page.id,
    notionPageUrl: page.url,
  };
}

async function readNotionResponseError(response: Response): Promise<string> {
  const body = await response.text();
  return `Notion request failed (${response.status}): ${body.slice(0, 500)}`;
}

async function findExistingNotionPage(args: {
  token: string;
  databaseId: string;
  replayUrl: string;
}): Promise<{ notionPageId: string; notionPageUrl: string } | null> {
  const response = await fetch(
    `https://api.notion.com/v1/databases/${args.databaseId}/query`,
    {
      method: "POST",
      headers: notionHeaders(args.token),
      body: JSON.stringify({
        page_size: 1,
        filter: {
          property: "Replay URL",
          url: {
            equals: args.replayUrl,
          },
        },
      }),
    },
  );
  if (!response.ok) {
    throw new Error(await readNotionResponseError(response));
  }

  const body = (await response.json()) as NotionQueryResponse;
  const existing = body.results?.[0];
  return existing ? getNotionPageData(existing) : null;
}

async function createNotionPage(args: {
  token: string;
  payload: ReturnType<typeof buildNotionBugReportPagePayload>;
}): Promise<{ notionPageId: string; notionPageUrl: string }> {
  const response = await fetch("https://api.notion.com/v1/pages", {
    method: "POST",
    headers: notionHeaders(args.token),
    body: JSON.stringify(args.payload),
  });
  if (!response.ok) {
    throw new Error(await readNotionResponseError(response));
  }

  return getNotionPageData((await response.json()) as NotionCreatePageResponse);
}

async function findNotionUserIdForReporter(args: {
  token: string;
  email: string;
  name: string;
}): Promise<string | null> {
  const normalizedEmail = args.email.trim().toLowerCase();
  const normalizedName = args.name.trim().toLowerCase();
  let cursor: string | undefined;
  let fallbackNameMatch: string | null = null;

  do {
    const url = new URL("https://api.notion.com/v1/users");
    url.searchParams.set("page_size", "100");
    if (cursor) {
      url.searchParams.set("start_cursor", cursor);
    }

    const response = await fetch(url, {
      method: "GET",
      headers: notionHeaders(args.token),
    });
    if (!response.ok) {
      throw new Error(await readNotionResponseError(response));
    }

    const body = (await response.json()) as NotionListUsersResponse;
    for (const user of body.results ?? []) {
      if (typeof user.id !== "string" || user.type !== "person") {
        continue;
      }

      const email =
        typeof user.person?.email === "string"
          ? user.person.email.trim().toLowerCase()
          : "";
      if (email.length > 0 && email === normalizedEmail) {
        return user.id;
      }

      const name = typeof user.name === "string" ? user.name.trim().toLowerCase() : "";
      if (
        fallbackNameMatch === null &&
        normalizedName.length > 0 &&
        name === normalizedName
      ) {
        fallbackNameMatch = user.id;
      }
    }

    cursor = typeof body.next_cursor === "string" ? body.next_cursor : undefined;
    if (body.has_more !== true) {
      cursor = undefined;
    }
  } while (cursor);

  return fallbackNameMatch;
}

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
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    const clinic = await ctx.db.get(report.clinicId);

    return {
      report,
      clinicName: clinic?.name ?? "Unknown clinic",
    };
  },
});

export const markNotionSyncing = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    if (report.notionSyncStatus === "synced") {
      return { shouldContinue: false, attempts: report.notionSyncAttempts };
    }
    if (report.notionSyncAttempts >= MAX_NOTION_SYNC_ATTEMPTS) {
      return { shouldContinue: false, attempts: report.notionSyncAttempts };
    }

    const attempts = report.notionSyncAttempts + 1;
    const timestamp = Date.now();
    await ctx.db.patch(report._id, {
      notionSyncStatus: "syncing",
      notionLastAttemptAt: timestamp,
      notionSyncAttempts: attempts,
      notionSyncError: undefined,
      updatedAt: timestamp,
    });

    return { shouldContinue: true, attempts };
  },
});

export const markNotionSyncSkipped = internalMutation({
  args: {
    bugReportId: v.id("bugReports"),
  },
  handler: async (ctx, args) => {
    const report = await requireBugReport(ctx, args.bugReportId);
    if (report.notionSyncStatus === "synced") {
      return false;
    }

    await ctx.db.patch(report._id, {
      notionSyncStatus: "skipped",
      notionSyncError: undefined,
      updatedAt: Date.now(),
    });

    return true;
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

    return true;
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
      return false;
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

    return true;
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
      const payload = await ctx.runQuery(
        internal.internal.bugReports.getNotionSyncPayload,
        { bugReportId: args.bugReportId },
      );
      const existing = await findExistingNotionPage({
        token: env.token,
        databaseId: env.databaseId,
        replayUrl,
      });
      const qaReviewerNotionUserId = await findNotionUserIdForReporter({
        token: env.token,
        email: payload.report.reportedByEmail,
        name: payload.report.reportedByName,
      });
      const notionPage =
        existing ??
        (await createNotionPage({
          token: env.token,
          payload: buildNotionBugReportPagePayload(
            payload.report,
            payload.clinicName,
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
      await ctx.runMutation(internal.internal.bugReports.markNotionSyncFailure, {
        bugReportId: args.bugReportId,
        errorMessage: `${buildNotionErrorMessage(error)}${replayUrlFallback}`,
      });
    }
  },
});
