import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";

export const notionSyncStatusValidator = v.union(
  v.literal("pending"),
  v.literal("syncing"),
  v.literal("synced"),
  v.literal("failed"),
  v.literal("skipped"),
);

export type NotionSyncStatus = Doc<"bugReports">["notionSyncStatus"];

export interface NotionBugReportsEnv {
  token: string;
  databaseId: string;
  appUrl: string;
  defaultStatus: string;
  defaultPriority: string;
  defaultEnvironment: string;
}

/** Values read from env (credentials only). */
export interface NotionBugReportsEnvRead {
  /** True when Notion token, database id, and `NAAB_PUBLIC_APP_URL` are all set. */
  enabled: boolean;
  token?: string;
  databaseId?: string;
  appUrl?: string;
}

type NotionRichText = {
  type: "text";
  text: {
    content: string;
    link?: { url: string } | null;
  };
};

type NotionBlock =
  | {
      object: "block";
      type: "paragraph";
      paragraph: { rich_text: NotionRichText[] };
    }
  | {
      object: "block";
      type: "divider";
      divider: Record<string, never>;
    };

/**
 * Native Notion icon (icon picker → Icons), red — matches the in-app bug glyph.
 * @see https://developers.notion.com/reference/emoji-and-icon#icon
 */
export const NOTION_BUG_REPORT_PAGE_ICON = {
  type: "icon" as const,
  icon: {
    name: "bug",
    color: "red" as const,
  },
};

export interface NotionBugReportPagePayload {
  parent: {
    database_id: string;
  };
  icon: {
    type: "icon";
    icon: {
      name: string;
      color:
        | "gray"
        | "lightgray"
        | "brown"
        | "yellow"
        | "orange"
        | "green"
        | "blue"
        | "purple"
        | "pink"
        | "red";
    };
  };
  properties: Record<string, unknown>;
  children: NotionBlock[];
}

/** Notion database field values — not configured via env (only token + database id are). */
const DEFAULT_NOTION_STATUS = "Backlog";
const DEFAULT_NOTION_PRIORITY = "P2 (Medium)";
const DEFAULT_NOTION_ENVIRONMENT = "Test";
const MAX_RICH_TEXT_LENGTH = 2000;
const MAX_ERROR_LENGTH = 1000;

export function readNotionBugReportsEnv(): NotionBugReportsEnvRead {
  const token = optionalEnv("NOTION_BUG_REPORTS_TOKEN");
  const databaseId = optionalEnv("NOTION_BUG_REPORTS_DATABASE_ID");
  const appUrl = optionalEnv("NAAB_PUBLIC_APP_URL");
  const enabled = Boolean(token && databaseId && appUrl);

  return {
    enabled,
    token,
    databaseId,
    appUrl,
  };
}

export function getRequiredNotionEnv(): NotionBugReportsEnv {
  const env = readNotionBugReportsEnv();
  if (!env.token) {
    throw new Error("NOTION_BUG_REPORTS_TOKEN is not configured");
  }
  if (!env.databaseId) {
    throw new Error("NOTION_BUG_REPORTS_DATABASE_ID is not configured");
  }
  if (!env.appUrl) {
    throw new Error("NAAB_PUBLIC_APP_URL is not configured");
  }

  return {
    token: env.token,
    databaseId: env.databaseId,
    appUrl: env.appUrl,
    defaultStatus: DEFAULT_NOTION_STATUS,
    defaultPriority: DEFAULT_NOTION_PRIORITY,
    defaultEnvironment: DEFAULT_NOTION_ENVIRONMENT,
  };
}

export function getInitialNotionSyncStatus(): NotionSyncStatus {
  return readNotionBugReportsEnv().enabled ? "pending" : "skipped";
}

export function buildReplayPageUrl(
  appUrl: string,
  bugReportId: Id<"bugReports"> | string,
): string {
  const baseUrl = appUrl.trim().replace(/\/+$/, "");
  return `${baseUrl}/session-replay/${bugReportId}`;
}

export function buildNotionBugReportPagePayload(
  report: Doc<"bugReports">,
  _clinicName: string,
  env: NotionBugReportsEnv,
  qaReviewerNotionUserId?: string | null,
): NotionBugReportPagePayload {
  const replayUrl = buildReplayPageUrl(env.appUrl, report._id);
  const description = report.description?.trim();
  const hasReplay = report.replayStorageId !== undefined;
  const reportedPageUrl =
    report.currentUrl.trim().length > 0 ? report.currentUrl.trim() : replayUrl;

  const children: NotionBlock[] = [];
  if (description !== undefined && description.length > 0) {
    children.push(paragraph(truncate(description, MAX_RICH_TEXT_LENGTH)));
    children.push(divider());
  }
  if (hasReplay) {
    children.push(paragraphLink("Open session replay", replayUrl));
  } else {
    children.push(paragraphLink("Open reported page", reportedPageUrl));
  }

  return {
    parent: {
      database_id: env.databaseId,
    },
    icon: NOTION_BUG_REPORT_PAGE_ICON,
    properties: {
      Title: {
        title: richTextTitle(report.title),
      },
      Status: {
        status: {
          name: env.defaultStatus,
        },
      },
      Priority: {
        select: {
          name: env.defaultPriority,
        },
      },
      Environment: {
        multi_select: [{ name: env.defaultEnvironment }],
      },
      "Reported Date": {
        date: {
          start: new Date(report.createdAt).toISOString(),
        },
      },
      "Replay URL": {
        url: replayUrl,
      },
      "Reporter Name": {
        rich_text: richTextTitle(reporterDisplayName(report.reportedByName)),
      },
      ...(qaReviewerNotionUserId
        ? {
            "QA Reviewer": {
              people: [{ id: qaReviewerNotionUserId }],
            },
          }
        : {}),
    },
    children,
  };
}

export function buildNotionErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unknown Notion sync error";
  const withoutBearer = raw.replace(
    /Bearer\s+[A-Za-z0-9_.-]+/gi,
    "Bearer [redacted]",
  );
  const withoutToken = withoutBearer.replace(
    /ntn_[A-Za-z0-9]+/gi,
    "[redacted-notion-token]",
  );

  return truncate(withoutToken, MAX_ERROR_LENGTH);
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

function reporterDisplayName(name: string): string {
  const t = name.trim();
  return t.length > 0 ? t : "Unknown reporter";
}

function richTextTitle(content: string): NotionRichText[] {
  return [
    {
      type: "text",
      text: {
        content: truncate(content, MAX_RICH_TEXT_LENGTH),
      },
    },
  ];
}

function divider(): NotionBlock {
  return {
    object: "block",
    type: "divider",
    divider: {},
  };
}

function paragraph(content: string): NotionBlock {
  return {
    object: "block",
    type: "paragraph",
    paragraph: {
      rich_text: richTextTitle(content),
    },
  };
}

function paragraphLink(content: string, url: string): NotionBlock {
  return {
    object: "block",
    type: "paragraph",
    paragraph: {
      rich_text: [
        {
          type: "text",
          text: {
            content: truncate(content, MAX_RICH_TEXT_LENGTH),
            link: { url },
          },
        },
      ],
    },
  };
}

function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}
